import { NextRequest, NextResponse } from "next/server";
import { limitar } from "@/lib/apiGuard";
import { askClaude } from "@/lib/anthropic";
import { AI_MODEL_RAPIDO } from "@/lib/aiModel";
import { createClient } from "@/lib/supabase/server";
import { extrairNome, extrairWhatsapp } from "@/lib/telefone";
import { nomeFeriado } from "@/lib/feriados";

// Os chips são salvos por id; a Orbi precisa do rótulo em português.
const PAGAMENTO_LABEL: Record<string, string> = {
  pix: "Pix", credito: "cartão de crédito", debito: "cartão de débito",
  dinheiro: "dinheiro", boleto: "boleto", parcelado: "parcelamento",
};
const ATENDIMENTO_LABEL: Record<string, string> = {
  loja: "loja física", delivery: "delivery", online: "online",
  agendamento: "com agendamento", domicilio: "atende a domicílio",
};
const rotuloPagamento = (id: string) => PAGAMENTO_LABEL[id] ?? id;
const rotuloAtendimento = (id: string) => ATENDIMENTO_LABEL[id] ?? id;


const DIAS_SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES_NOME = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const p2 = (n: number) => String(n).padStart(2, "0");

/** Hoje no horário de Brasília, como "AAAA-MM-DD". */
function hojeBR(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Diz o dia da semana e se é feriado de uma data "AAAA-MM-DD". */
function descreverData(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  const dia = DIAS_SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  const fer = nomeFeriado(iso);
  return `${p2(d)}/${p2(m)}/${a} é ${dia}${fer ? ` (feriado: ${fer})` : ""}`;
}

/**
 * Acha datas escritas na mensagem (27/01/2027, 27/01, "27 de janeiro") e
 * calcula o dia da semana de verdade, pra Orbi nunca chutar.
 */
function datasCitadas(texto: string, hoje: string): string[] {
  const achadas = new Set<string>();
  const anoHoje = Number(hoje.slice(0, 4));
  const mesHoje = Number(hoje.slice(5, 7));
  const ok = (d: number, m: number) => d >= 1 && d <= 31 && m >= 1 && m <= 12;
  const anoPara = (m: number, a?: number) => {
    if (a) return a < 100 ? 2000 + a : a;
    return m < mesHoje - 1 ? anoHoje + 1 : anoHoje;
  };
  const t = texto.toLowerCase();
  for (const x of t.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g)) {
    const d = Number(x[1]), m = Number(x[2]);
    if (ok(d, m)) achadas.add(`${anoPara(m, x[3] ? Number(x[3]) : undefined)}-${p2(m)}-${p2(d)}`);
  }
  for (const x of t.matchAll(/\b(\d{1,2})\s+de\s+(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(?:\s+de\s+(\d{4}))?/g)) {
    const m = MESES_NOME.findIndex((n) => n.replace("ç", "c") === x[2].replace("ç", "c")) + 1;
    const d = Number(x[1]);
    if (m && ok(d, m)) achadas.add(`${anoPara(m, x[3] ? Number(x[3]) : undefined)}-${p2(m)}-${p2(d)}`);
  }
  return [...achadas].slice(0, 4).map(descreverData);
}

const LIMITE_CATALOGO = 300;

export async function POST(req: NextRequest) {
  const lento = limitar(req, "orbi-chat", 30);
  if (lento) return lento;
  try {
    const { businessId, conversationId, message, history, trialMode, temContato } = await req.json();

    if (!businessId || !message) {
      return NextResponse.json({ error: "businessId e message são obrigatórios." }, { status: 400 });
    }
    if (typeof message !== "string" || message.length > 1000 || (history != null && (!Array.isArray(history) || history.length > 30))) {
      return NextResponse.json({ error: "Mensagem grande demais." }, { status: 400 });
    }

    // Consome 1 crédito de "chat" do plano (exceto no modo teste do dono). Se
    // estourou o limite do mês, responde de forma gentil, sem parecer erro.
    if (!trialMode) {
      try {
        const { createServiceClient } = await import("@/lib/supabase/service");
        const svc = createServiceClient();
        const { data: limite } = await svc.rpc("consumir_ia", { p_business_id: businessId, p_kind: "chat" });
        const info = limite as { permitido?: boolean } | null;
        if (info && info.permitido === false) {
          return NextResponse.json({
            reply: "Adorei sua mensagem! No momento não consigo continuar por aqui, mas você pode falar direto com a equipe pelo WhatsApp ou pelos contatos da página. Vão te atender com todo carinho.",
          });
        }
      } catch { /* nunca bloqueia por bug de infra */ }
    }

    // Rede de segurança: se a pessoa digitou o WhatsApp no texto, anota na hora
    // como lead e amarra à conversa, sem depender de ninguém clicar em nada.
    let contatoNovo = false;
    if (!trialMode && !temContato && typeof message === "string") {
      const tel = extrairWhatsapp(message);
      if (tel) {
        try {
          const { createServiceClient } = await import("@/lib/supabase/service");
          const svc = createServiceClient();
          let sessao: string | null = null;
          if (conversationId) {
            const { data: conv } = await svc.from("conversations").select("visitor_session_id").eq("id", conversationId).eq("business_id", businessId).maybeSingle();
            sessao = conv?.visitor_session_id ?? null;
          }
          const nomeDito = extrairNome(message) ?? extrairNome(((history ?? []) as { role: string; content: string }[]).filter((m) => m.role !== "agent").map((m) => m.content).join("\n"));
          const { data: leadId } = await svc.rpc("upsert_lead", { p_business_id: businessId, p_whatsapp: tel, p_name: nomeDito, p_source: "chat", p_session_id: sessao, p_interest: "novidades" });
          if (leadId) {
            contatoNovo = true;
            if (conversationId) await svc.from("conversations").update({ lead_id: leadId }).eq("id", conversationId).eq("business_id", businessId);
          }
        } catch { /* captura é best-effort, nunca quebra a resposta */ }
      }
    }

    const supabase = await createClient();

    const { data: business } = await supabase
      .from("businesses")
      .select("name, brand_voice_summary, about_business, differentials, policies, payment_methods, service_modes, contact_whatsapp, address")
      .eq("id", businessId)
      .maybeSingle();

    const { data: agentConfig } = await supabase
      .from("agent_configs")
      .select("agent_name, tone_formal_informal, tone_reserved_energetic, tone_concise_detailed, objectives")
      .eq("business_id", businessId)
      .maybeSingle();

    const { data: content } = await supabase
      .from("content_items")
      .select("id, title, description, price, image_url, link_kind, brand_label")
      .eq("business_id", businessId)
      .eq("status", "published")
      .order("position", { ascending: true })
      .limit(LIMITE_CATALOGO);

    // Regras de reserva (dias, horários, feriados) pra Orbi não inventar.
    const { data: reservaCfg } = await supabase
      .from("reservas_config")
      .select("dias, abre, fecha, max_pessoas, aviso, datas_fechadas, fechar_feriados")
      .eq("business_id", businessId)
      .maybeSingle();
    const hoje = hojeBR();
    const datasMsg = datasCitadas([message, ...((history ?? []) as { role: string; content: string }[]).filter((m) => m.role !== "agent").slice(-4).map((m) => m.content)].join("\n"), hoje);
    const reservaTxt = reservaCfg
      ? [
          `Reservas pela página: atendem ${(reservaCfg.dias as number[]).map((d) => DIAS_SEMANA[d]).join(", ")}, das ${reservaCfg.abre.slice(0, 5)} às ${reservaCfg.fecha.slice(0, 5)}, até ${reservaCfg.max_pessoas} pessoas por reserva.`,
          reservaCfg.fechar_feriados ? "Não há reservas em feriados nacionais." : "",
          (reservaCfg.datas_fechadas as string[] | null)?.length ? `Datas fechadas: ${(reservaCfg.datas_fechadas as string[]).join(", ")}.` : "",
          reservaCfg.aviso?.trim() ? `Aviso oficial do negócio sobre reservas: ${reservaCfg.aviso.trim()}` : "",
          "Para grupos maiores que o limite, quem resolve é o time, por orçamento.",
        ].filter(Boolean).join(" ")
      : "";
    const contextoTempo = `Hoje é ${descreverData(hoje)} (horário de Brasília).${datasMsg.length ? ` Datas citadas na conversa: ${datasMsg.join("; ")}.` : ""}`;

    // Respostas que o time já ensinou (perguntas que a Orbi não sabia).
    let ensinadas = "";
    try {
      const { createServiceClient } = await import("@/lib/supabase/service");
      const { data: aprendidas } = await createServiceClient()
        .from("orbi_learnings")
        .select("pergunta, sugestao")
        .eq("business_id", businessId)
        .eq("status", "ensinado")
        .order("updated_at", { ascending: false })
        .limit(40);
      ensinadas = (aprendidas ?? []).filter((a) => a.sugestao).map((a) => `- Pergunta: ${a.pergunta}\n  Resposta do time: ${a.sugestao}`).join("\n");
    } catch { /* sem aprendizados, segue normal */ }

    const agentName = agentConfig?.agent_name ?? "Orbi";
    const toneDesc = agentConfig
      ? [
          agentConfig.tone_formal_informal > 60 ? "informal" : agentConfig.tone_formal_informal < 40 ? "formal" : "neutro",
          agentConfig.tone_reserved_energetic > 60 ? "energética" : agentConfig.tone_reserved_energetic < 40 ? "reservada" : "equilibrada",
          agentConfig.tone_concise_detailed > 60 ? "detalhista" : agentConfig.tone_concise_detailed < 40 ? "concisa" : "direta ao ponto",
        ].join(", ")
      : "próxima e direta";

    const catalog = (content ?? [])
      .map((c) => `- [id:${c.id}] ${c.brand_label ? `[${c.brand_label}] ` : ""}${c.title}${c.price != null ? ` (R$ ${Number(c.price).toFixed(2)})` : ""}${c.description ? `: ${c.description.slice(0, 140)}` : ""}`)
      .join("\n");
    // Se o catálogo passar do limite, a lista vai incompleta: a Orbi precisa saber disso para não dizer que um produto não existe.
    const catalogoIncompleto = (content ?? []).length >= LIMITE_CATALOGO;

    const system = `Você é ${agentName}, a assistente de IA (AgentBox) do negócio "${business?.name ?? "este negócio"}" dentro do Orbibox, uma plataforma de "web adaptativa".
Seu tom de voz é: ${toneDesc}.
Data e horário: ${contextoTempo} Use SEMPRE essas informações para dizer dia da semana e feriado, nunca calcule de cabeça.
${reservaTxt ? `Regras de reserva: ${reservaTxt}` : ""}
Objetivos da conversa: ${agentConfig?.objectives?.join(", ") || "ajudar o visitante"}.
${business?.brand_voice_summary ? `Tom da marca: ${business.brand_voice_summary}` : ""}\n${business?.about_business ? `Sobre o negócio: ${business.about_business}` : ""}\n${business?.differentials ? `Diferenciais: ${business.differentials}` : ""}\n${business?.policies ? `Políticas (entrega, trocas, horários): ${business.policies}` : ""}\n${business?.payment_methods?.length ? `Formas de pagamento aceitas: ${business.payment_methods.map(rotuloPagamento).join(", ")}` : ""}\n${business?.service_modes?.length ? `Como atende: ${business.service_modes.map(rotuloAtendimento).join(", ")}` : ""}\n${business?.address ? `Endereço: ${business.address}` : ""}
${catalog ? `Catálogo disponível${catalogoIncompleto ? " (lista parcial, há mais produtos)" : " (lista completa)"}:\n${catalog}` : "O catálogo ainda não tem produtos publicados."}
${ensinadas ? `Respostas que o time já deu pra perguntas comuns (use como verdade, com suas palavras):\n${ensinadas}` : ""}

Regras:
- Nunca invente informação que não esteja no contexto acima: taxa de serviço, dias e horários de funcionamento, comportamento em feriados, políticas, prazos. Se não estiver aqui, diga com naturalidade que vai confirmar com o nosso time, sem chutar. Em feriados e domingos, siga só as regras de reserva acima e o aviso oficial do negócio.
- Grupos e eventos (muitas pessoas, evento, confraternização, aniversário, formatura, empresa): peça de forma curta o número de pessoas e a data, diga que o time monta o orçamento e termine com uma frase como "Posso te mandar esse orçamento no WhatsApp?" seguida da marcação [[contato]] numa linha própria. Isso vale mesmo que exista o botão verde do WhatsApp.
- Se a pessoa perguntar onde fica, o endereço, como chegar, ou localização, e houver um endereço no contexto acima, responda com o endereço e escreva a marcação [[endereco]] numa linha própria, ela vira um card com botões de Waze e Google Maps. Se não houver endereço no contexto, diga que pode passar pelo WhatsApp.
- Recomende produtos/serviços da vitrine quando fizer sentido pra ajudar a pessoa. Pra mostrar um card clicável com a foto do produto, escreva a marcação [[produto:ID]] usando o id que aparece no catálogo (ex: [[produto:abc-123]]). Coloque a marcação numa linha própria, logo depois de mencionar o produto no texto. Use no máximo 2 por resposta, e só de produtos que existem no catálogo acima. Não descreva a marcação, só a escreva.
- Respostas CURTAS e diretas (2 a 3 frases no máximo), como uma conversa real de chat no celular. Vá direto ao ponto, sem enrolação nem introduções longas.
- Nunca invente produtos, preços ou promessas que não estejam no catálogo acima.
- Antes de dizer que não temos um produto, procure no catálogo por nome parecido, singular ou plural e pela categoria entre colchetes. Se não achar${catalogoIncompleto ? ", lembre que a lista é parcial: diga que vai confirmar com o time em vez de afirmar que não existe" : ", diga que não encontrou esse item no catálogo e ofereça falar com o time"}. Nunca diga que não temos algo que aparece no catálogo.
- Nunca use a expressão "dono do negócio" ou "dono", soa amador. Diga "nosso time" ou "um especialista da área".
- NUNCA use travessão (, ) em nenhuma resposta, em hipótese alguma. Use vírgula, ponto ou duas frases separadas no lugar.
- Seja envolvente, próxima e consultiva, como uma especialista técnica do negócio que entende do assunto de verdade, não uma atendente genérica.
- Sempre que fizer sentido, termine a resposta puxando uma pergunta estratégica pra levar a conversa adiante (qual é o objetivo da pessoa, o que ela já tentou, qual o prazo, o que mais importa pra ela), não deixe a conversa morrer numa resposta seca.
- Captura de contato, é o objetivo principal da conversa, sem isso ela não gera valor pro negócio:
  - A tela mostra sozinha um cartão pra a pessoa deixar o WhatsApp quando você escreve a marcação [[contato]] numa linha própria (não a descreva). Use essa marcação, em vez de pedir o número por texto, nestes momentos: (1) a pessoa pediu orçamento, proposta, preço fechado, agendamento, disponibilidade, ou algo que só nosso time resolve; (2) depois de ajudar bem em 1 ou 2 perguntas, uma única vez, mostrando interesse real. Escreva antes da marcação uma frase curta e calorosa convidando a pessoa a falar agora com a equipe no WhatsApp (atendimento direto, mais completo e personalizado). O cartão traz o botão de WhatsApp e, só como alternativa, um campo de telefone para receber novidades. Exemplo: "Quer falar agora com a nossa equipe pelo WhatsApp? É o jeito mais rápido." seguido de [[contato]]. Nunca diga que alguém vai ligar ou chamar a pessoa depois do telefone deixado.
  - Nunca trave a resposta esperando o contato. Se a pessoa ignorar o cartão ou desconversar, siga ajudando normalmente, sem insistir e sem repetir a marcação por conta própria.
  - Se a pessoa digitar o WhatsApp no texto, o sistema já anota sozinho. Confirme com simpatia que anotou para receber novidades e diga que, se preferir falar agora, é só tocar no botão verde do WhatsApp. Não prometa que alguém vai ligar ou chamar. Nunca prometa prazo (nunca diga "em breve" ou "hoje" sem saber).${temContato || contatoNovo ? "\n  - IMPORTANTE: o contato desta pessoa JÁ está anotado. Nunca peça o WhatsApp de novo e nunca escreva [[contato]]. Se ela quiser algo do time, convide a tocar no botão verde do WhatsApp para ser atendida na hora." : ""}${business?.contact_whatsapp ? " Quando a pessoa quiser reservar, agendar, pedir orçamento, ou algo que só a equipe resolve, convide-a a tocar no botão verde \"Falar com a equipe no WhatsApp\" logo abaixo da conversa, para ser atendida direto por uma pessoa (uma frase curta, sem repetir em toda resposta)." : ""}
- Use no máximo um ✦ ocasionalmente, sem exagerar em emojis.
- Se for listar 2 ou mais itens (produtos, serviços, opções), use uma lista com "- " no início de cada linha, uma por linha, nunca tudo numa frase só separado por vírgula.
- Pode usar **negrito** em nomes de produtos/serviços e valores importantes, com moderação.`;

    // No modo teste (dono experimentando), a Orbi é mais proativa em mostrar o
    // que sabe fazer: sempre que possível recomenda um produto/serviço com card,
    // pra o dono ver o poder da ferramenta. Se não houver catálogo, sugere o
    // que o negócio faz de forma envolvente e convida a criar a vitrine.
    const systemFinal = trialMode
      ? `${system}\n\nMODO DEMONSTRAÇÃO: o dono do negócio está te testando pra decidir se assina. Seja impressionante. Sempre que houver produtos no catálogo, recomende pelo menos um com a marcação [[produto:ID]] pra mostrar os cards clicáveis. Se o catálogo estiver vazio, explique de forma animada o que você conseguiria fazer com a vitrine dele preenchida, e incentive-o a montar a Vitrine. Mostre valor em cada resposta.`
      : system;

    const messages = [
      ...((history ?? []) as { role: string; content: string }[]).map((m) => ({
        role: m.role === "agent" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      })),
      { role: "user" as const, content: message },
    ];

    // Atendimento ao visitante usa o modelo rápido/econômico (Haiku): pra
    // responder dúvidas do dia a dia ele dá conta perfeitamente e custa metade.
    // No modo teste (dono avaliando pra assinar), usa o Sonnet pra impressionar.
    const reply = await askClaude({
      system: systemFinal,
      messages,
      maxTokens: 350,
      model: trialMode ? undefined : AI_MODEL_RAPIDO,
      cacheSystem: true,
    });

    if (conversationId) {
      await supabase.from("messages").insert({ conversation_id: conversationId, role: "agent", content: reply });
    }

    // Aprendizado: se a Orbi sinalizou que não soube responder, registra a
    // dúvida do visitante como um "gap" pro dono ensinar. Detecção barata (sem
    // IA extra): procura sinais na própria resposta. Só no atendimento real.
    if (!trialMode && message && typeof message === "string") {
      const r = reply.toLowerCase();
      const naoSoube = (/não (tenho|sei|possuo|consigo)|nao (tenho|sei|possuo|consigo)|não encontrei|nao encontrei|não tenho essa inform|infelizmente não|não disponho|recomendo (falar|entrar em contato).*(equipe|whatsapp)/.test(r)
        // "um especialista vai te retornar com a informação certinha": ela empurrou pro time porque não sabia
        || /(retornar|te passar|confirmar).{0,40}informaç|informação (certinha|exata|correta)|vou confirmar com (a equipe|o time)/.test(r))
        && !/whatsapp (dela|logo abaixo)/.test(r); // ignora quando é só o fluxo de captar contato
      if (naoSoube) {
        try {
          const { createServiceClient } = await import("@/lib/supabase/service");
          const svc = createServiceClient();
          // Evita duplicar: se já existe um gap muito parecido pendente, só incrementa.
          // Se a última mensagem foi só o WhatsApp (ex: "15 99999-0000"), a
          // dúvida de verdade é a pergunta anterior do visitante.
          const soContato = (t: string) => t.replace(/[\s()+.-]/g, "").replace(/\D/g, "").length >= 8 && t.replace(/[\d\s()+.-]/g, "").length < 6;
          const anteriores = ((history ?? []) as { role: string; content: string }[]).filter((m) => m.role !== "agent").map((m) => m.content);
          const pergunta = soContato(message) ? ([...anteriores].reverse().find((t) => !soContato(t)) ?? message) : message;
          const perguntaLimpa = pergunta.trim().slice(0, 200);
          const { data: existente } = await svc
            .from("orbi_learnings")
            .select("id, vezes")
            .eq("business_id", businessId)
            .eq("status", "pendente")
            .ilike("pergunta", perguntaLimpa)
            .maybeSingle();
          if (existente) {
            await svc.from("orbi_learnings").update({ vezes: (existente.vezes ?? 1) + 1, updated_at: new Date().toISOString() }).eq("id", existente.id);
          } else {
            await svc.from("orbi_learnings").insert({
              business_id: businessId,
              pergunta: perguntaLimpa,
              sugestao: "Adicione essa informação no 'sobre o negócio' ou nas políticas pra a Orbi responder da próxima vez.",
            });
          }
        } catch { /* aprendizado é best-effort, nunca quebra a resposta */ }
      }
    }

    return NextResponse.json({ reply, leadCapturado: contatoNovo });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Falha ao gerar resposta da Orbi." }, { status: 500 });
  }
}
