@AGENTS.md

## Publicação na Vercel (regra fixa, para controlar custo)

Cada push na branch main gera um build pago na Vercel. Por isso:

- Termine e teste tudo localmente (npm run build e o servidor local) antes de publicar.
- Faça um único push para a main por pedido concluído. Pode haver vários commits locais, mas o push é um só, no fim.
- Não faça push a cada ajuste pequeno nem vários pushes seguidos durante a mesma tarefa.
- Os previews de branch estão desligados na Vercel. Não abra branch ou PR só para ver preview.
- Mudanças só em arquivos .md não geram build.
