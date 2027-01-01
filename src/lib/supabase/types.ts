export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: { PostgrestVersion: "14.5" }
  public: {
    Tables: {
      agent_configs: {
        Row: { agent_name: string; business_id: string; created_at: string; id: string; objectives: string[]; orbi_colors: Json; sample_responses: Json; tone_concise_detailed: number; tone_formal_informal: number; tone_reserved_energetic: number; suggested_questions: Json; curation_question: string | null; curation_options: Json; updated_at: string }
        Insert: { agent_name?: string; business_id: string; created_at?: string; id?: string; objectives?: string[]; orbi_colors?: Json; sample_responses?: Json; tone_concise_detailed?: number; tone_formal_informal?: number; tone_reserved_energetic?: number; suggested_questions?: Json; curation_question?: string | null; curation_options?: Json; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["agent_configs"]["Insert"]>
        Relationships: []
      }
      businesses: {
        Row: { objetivo: string | null; conversao: string | null; resumo_semanal: boolean; about_business: string | null; address: string | null; contact_email: string | null; contact_phone: string | null; contact_site: string | null; contact_whatsapp: string | null; differentials: string | null; differentials_cards: Json; site_analysis: Json; policies: string | null; customer_classes: string[] | null; customer_ages: string[] | null; payment_methods: string[] | null; service_modes: string[] | null; site_type: string | null; story_photos: string[]; story_photo_format: string | null; vitrine_categories: string[]; vitrine_cover_url: string | null; vitrine_cover_urls: string[]; hero_question: string | null; brand_colors: Json; brand_personality: Json; brand_font: string | null; brand_voice_summary: string | null; created_at: string; id: string; instagram_handle: string | null; last_import_at: string | null; last_import_url: string | null; logo_url: string | null; logo_gallery: Json; hero_avatar: string | null; hero_gradient: Json; hero_style: string; oculto_no_descobrir: boolean; home_mode: string; home_destaques: Json; vitrine: Json | null; home_ocultar_nome: boolean; catalog_title: string | null; catalog_subtitle: string | null; tour_completed_at: string | null; vitrine_intro_seen: boolean; vitrine_lead_top: boolean; orbi_trial_count: number; orbi_trial_last_at: string | null; share_image_url: string | null; share_description: string | null; name: string; onboarding_status: string; owner_id: string; slug: string; updated_at: string; website_url: string | null }
        Insert: { objetivo?: string | null; conversao?: string | null; resumo_semanal?: boolean; about_business?: string | null; address?: string | null; contact_email?: string | null; contact_phone?: string | null; contact_site?: string | null; contact_whatsapp?: string | null; differentials?: string | null; differentials_cards?: Json; site_analysis?: Json; policies?: string | null; customer_classes?: string[] | null; customer_ages?: string[] | null; payment_methods?: string[] | null; service_modes?: string[] | null; site_type?: string | null; story_photos?: string[]; story_photo_format?: string | null; vitrine_categories?: string[]; vitrine_cover_url?: string | null; vitrine_cover_urls?: string[]; hero_question?: string | null; brand_colors?: Json; brand_personality?: Json; brand_font?: string | null; brand_voice_summary?: string | null; created_at?: string; id?: string; instagram_handle?: string | null; last_import_at?: string | null; last_import_url?: string | null; logo_url?: string | null; logo_gallery?: Json; hero_avatar?: string | null; hero_gradient?: Json; hero_style?: string; home_mode?: string; home_destaques?: Json; vitrine?: Json | null; home_ocultar_nome?: boolean; catalog_title?: string | null; catalog_subtitle?: string | null; tour_completed_at?: string | null; vitrine_intro_seen?: boolean; vitrine_lead_top?: boolean; orbi_trial_count?: number; orbi_trial_last_at?: string | null; share_image_url?: string | null; share_description?: string | null; name: string; onboarding_status?: string; owner_id: string; slug: string; updated_at?: string; website_url?: string | null }
        Update: Partial<Database["public"]["Tables"]["businesses"]["Insert"]>
        Relationships: []
      }
      campaigns: {
        Row: { ai_recommended_time: boolean; business_id: string; channel: string; content: string | null; created_at: string; id: string; performance: Json; recommended_content_id: string | null; scheduled_at: string | null; status: string; title: string; updated_at: string }
        Insert: { ai_recommended_time?: boolean; business_id: string; channel: string; content?: string | null; created_at?: string; id?: string; performance?: Json; recommended_content_id?: string | null; scheduled_at?: string | null; status?: string; title: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["campaigns"]["Insert"]>
        Relationships: []
      }
      content_items: { Row: { target_url: string | null; link_kind: string | null; ai_optimized: boolean; ai_score: number | null; box_color: string; footer_color: string | null; title_placement: string; box_style: string; starts_at: string | null; ends_at: string | null; brand_label: string | null; layout_size: string; business_id: string; created_at: string; description: string | null; gallery_urls: string[]; gallery_ratio: string | null; photo_format: string | null; id: string; image_is_placeholder: boolean; image_url: string | null; images: Json; position: number; price: number | null; price_type: string; price_max: number | null; duracao: string | null; source_url: string | null; status: string; title: string; type: string; updated_at: string; highlight_stat: string | null; orbi_hook: string | null; highlights: string[] | null; lista: Json | null; apenas_fas: boolean }
        Insert: { target_url?: string | null; link_kind?: string | null; ai_optimized?: boolean; ai_score?: number | null; box_color?: string; footer_color?: string | null; title_placement?: string; box_style?: string; starts_at?: string | null; ends_at?: string | null; brand_label?: string | null; layout_size?: string; business_id: string; created_at?: string; description?: string | null; gallery_urls?: string[]; gallery_ratio?: string | null; photo_format?: string | null; id?: string; image_is_placeholder?: boolean; image_url?: string | null; images?: Json; position?: number; price?: number | null; price_type?: string; price_max?: number | null; duracao?: string | null; source_url?: string | null; status?: string; title: string; type: string; updated_at?: string; highlight_stat?: string | null; orbi_hook?: string | null; highlights?: string[] | null; lista?: Json | null; apenas_fas?: boolean }
        Update: Partial<Database["public"]["Tables"]["content_items"]["Insert"]>
        Relationships: []
      }
      funnel_events: { Row: { id: number; user_id: string; business_id: string | null; evento: string; meta: Json; created_at: string }; Insert: { id?: number; user_id?: string; business_id?: string | null; evento: string; meta?: Json; created_at?: string }; Update: Partial<Database["public"]["Tables"]["funnel_events"]["Insert"]>; Relationships: [] }
      click_events: { Row: { business_id: string; content_item_id: string | null; created_at: string; id: string; kind: string; target_url: string | null; visitor_session_id: string | null }; Insert: { business_id: string; content_item_id?: string | null; created_at?: string; id?: string; kind: string; target_url?: string | null; visitor_session_id?: string | null }; Update: Partial<Database["public"]["Tables"]["click_events"]["Insert"]>; Relationships: [] }
      conversations: {
        Row: { business_id: string; channel: string; ended_at: string | null; id: string; seen_by_owner: boolean; started_at: string; status: string; visitor_session_id: string | null ; lead_id: string | null; summary: string | null; temperature: number | null; analyzed_at: string | null }
        Insert: { business_id: string; channel?: string; ended_at?: string | null; id?: string; seen_by_owner?: boolean; started_at?: string; status?: string; visitor_session_id?: string | null ; lead_id?: string | null; summary?: string | null; temperature?: number | null; analyzed_at?: string | null }
        Update: Partial<Database["public"]["Tables"]["conversations"]["Insert"]>
        Relationships: []
      }
      messages: {
        Row: { content: string; conversation_id: string; created_at: string; id: string; role: string }
        Insert: { content: string; conversation_id: string; created_at?: string; id?: string; role: string }
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>
        Relationships: []
      }
      opportunities: {
        Row: { business_id: string; category: string | null; created_at: string; description: string | null; id: string; impact_score: number | null; related_content_id: string | null; status: string; title: string }
        Insert: { business_id: string; category?: string | null; created_at?: string; description?: string | null; id?: string; impact_score?: number | null; related_content_id?: string | null; status?: string; title: string }
        Update: Partial<Database["public"]["Tables"]["opportunities"]["Insert"]>
        Relationships: []
      }
      profiles: {
        Row: { avatar_url: string | null; created_at: string; email: string; full_name: string | null; id: string; updated_at: string }
        Insert: { avatar_url?: string | null; created_at?: string; email: string; full_name?: string | null; id: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>
        Relationships: []
      }
      pulse_metrics: {
        Row: { business_id: string; conversion_score: number | null; created_at: string; discovery_score: number | null; id: string; interest_score: number | null; metric_date: string; overall_score: number | null; relationship_score: number | null }
        Insert: { business_id: string; conversion_score?: number | null; created_at?: string; discovery_score?: number | null; id?: string; interest_score?: number | null; metric_date?: string; overall_score?: number | null; relationship_score?: number | null }
        Update: Partial<Database["public"]["Tables"]["pulse_metrics"]["Insert"]>
        Relationships: []
      }
      smart_boxes: {
        Row: { auto_arranged: boolean; box_type: string; business_id: string; config: Json; created_at: string; id: string; is_active: boolean; position: number; title: string | null; updated_at: string; starts_at: string | null; ends_at: string | null }
        Insert: { auto_arranged?: boolean; box_type: string; business_id: string; config?: Json; created_at?: string; id?: string; is_active?: boolean; position?: number; title?: string | null; updated_at?: string; starts_at?: string | null; ends_at?: string | null }
        Update: Partial<Database["public"]["Tables"]["smart_boxes"]["Insert"]>
        Relationships: []
      }
      plans: {
        Row: { id: string; name: string; description: string | null; monthly_price_cents: number; yearly_price_cents: number; stripe_product_id: string | null; stripe_price_id_monthly: string | null; stripe_price_id_yearly: string | null; max_businesses: number; has_ai_chat: boolean; has_vouchers: boolean; created_at: string; updated_at: string }
        Insert: { id: string; name: string; description?: string | null; monthly_price_cents: number; yearly_price_cents: number; stripe_product_id?: string | null; stripe_price_id_monthly?: string | null; stripe_price_id_yearly?: string | null; max_businesses?: number; has_ai_chat?: boolean; has_vouchers?: boolean; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["plans"]["Insert"]>
        Relationships: []
      }
      subscriptions: {
        Row: { id: string; owner_id: string; plan_id: string; billing_cycle: string; status: string; stripe_customer_id: string | null; stripe_subscription_id: string | null; stripe_price_id: string | null; trial_ends_at: string | null; current_period_end: string | null; cancel_at_period_end: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; owner_id: string; plan_id: string; billing_cycle?: string; status?: string; stripe_customer_id?: string | null; stripe_subscription_id?: string | null; stripe_price_id?: string | null; trial_ends_at?: string | null; current_period_end?: string | null; cancel_at_period_end?: boolean; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["subscriptions"]["Insert"]>
        Relationships: []
      }
      voucher_convites: { Row: { id: string; voucher_id: string; business_id: string; codigo: string; nome: string | null; whatsapp: string | null; status: "pendente" | "ativado" | "usado" | "cancelado" | "bloqueado"; tentativas: number; redemption_code: string | null; dispositivo: string | null; ativado_em: string | null; usado_em: string | null; created_at: string }; Insert: { id?: string; voucher_id: string; business_id: string; codigo: string; nome?: string | null; whatsapp?: string | null; status?: string; tentativas?: number; redemption_code?: string | null; dispositivo?: string | null; ativado_em?: string | null; usado_em?: string | null; created_at?: string }; Update: Partial<Database["public"]["Tables"]["voucher_convites"]["Insert"]>; Relationships: [] }
      voucher_convite_log: { Row: { id: number; convite_id: string | null; voucher_id: string; business_id: string; evento: string; detalhe: string | null; ip_hash: string | null; criado_em: string }; Insert: { id?: number; convite_id?: string | null; voucher_id: string; business_id: string; evento: string; detalhe?: string | null; ip_hash?: string | null; criado_em?: string }; Update: Partial<Database["public"]["Tables"]["voucher_convite_log"]["Insert"]>; Relationships: [] }
      vouchers: {
        Row: { id: string; business_id: string; title: string; description: string | null; discount_type: string; discount_value: number; quantity_total: number; quantity_claimed: number; expires_hours: number | null; is_active: boolean; image_url: string | null; badge: string | null; color: string; show_discount: boolean; created_at: string; updated_at: string; apenas_fas: boolean; sugerido: boolean; dias_semana: number[] | null; hora_inicio: string | null; hora_fim: string | null; privado: boolean; verificacao: string }
        Insert: { id?: string; business_id: string; title: string; description?: string | null; discount_type: string; discount_value: number; quantity_total: number; quantity_claimed?: number; expires_hours?: number | null; is_active?: boolean; image_url?: string | null; badge?: string | null; color?: string; show_discount?: boolean; created_at?: string; updated_at?: string; apenas_fas?: boolean; sugerido?: boolean; dias_semana?: number[] | null; hora_inicio?: string | null; hora_fim?: string | null; privado?: boolean; verificacao?: string }
        Update: Partial<Database["public"]["Tables"]["vouchers"]["Insert"]>
        Relationships: []
      }
      customers: {
        Row: { id: string; nome: string | null; foto_url: string | null; telefone: string | null; telefone_verificado: boolean; mostrar_marcas: boolean; criado_em: string }
        Insert: { id: string; nome?: string | null; foto_url?: string | null; telefone?: string | null; telefone_verificado?: boolean; mostrar_marcas?: boolean; criado_em?: string }
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>
        Relationships: []
      }
      fans: {
        Row: { business_id: string; customer_id: string; criado_em: string; visivel: boolean; aceite_whatsapp: boolean; aceite_em: string | null }
        Insert: { business_id: string; customer_id: string; criado_em?: string; visivel?: boolean; aceite_whatsapp?: boolean; aceite_em?: string | null }
        Update: Partial<Database["public"]["Tables"]["fans"]["Insert"]>
        Relationships: []
      }
      likes: {
        Row: { customer_id: string; business_id: string; alvo: string; alvo_id: string; criado_em: string }
        Insert: { customer_id: string; business_id: string; alvo?: string; alvo_id: string; criado_em?: string }
        Update: Partial<Database["public"]["Tables"]["likes"]["Insert"]>
        Relationships: []
      }
      reviews: {
        Row: { id: string; business_id: string; customer_id: string; nota: number; comentario: string | null; nome_visivel: string; mostrar_foto: boolean; resposta_dono: string | null; resposta_em: string | null; revisao_pedida: boolean; status: string; criado_em: string }
        Insert: { id?: string; business_id: string; customer_id: string; nota: number; comentario?: string | null; nome_visivel?: string; mostrar_foto?: boolean; resposta_dono?: string | null; resposta_em?: string | null; revisao_pedida?: boolean; status?: string; criado_em?: string }
        Update: Partial<Database["public"]["Tables"]["reviews"]["Insert"]>
        Relationships: []
      }
      voucher_redemptions: {
        Row: { id: string; voucher_id: string; business_id: string; code: string; visitor_name: string | null; visitor_whatsapp: string | null; status: string; claimed_at: string; expires_at: string | null; redeemed_at: string | null; created_at: string; customer_id: string | null; atendente: string | null }
        Insert: { id?: string; voucher_id: string; business_id: string; code: string; visitor_name?: string | null; visitor_whatsapp?: string | null; status?: string; claimed_at?: string; expires_at?: string | null; redeemed_at?: string | null; created_at?: string; customer_id?: string | null; atendente?: string | null }
        Update: Partial<Database["public"]["Tables"]["voucher_redemptions"]["Insert"]>
        Relationships: []
      }
      voucher_billing_events: {
        Row: { id: string; business_id: string; owner_id: string; voucher_redemption_id: string; amount_cents: number; billing_period: string; stripe_invoice_item_id: string | null; charge_error: string | null; created_at: string }
        Insert: { id?: string; business_id: string; owner_id: string; voucher_redemption_id: string; amount_cents?: number; billing_period: string; stripe_invoice_item_id?: string | null; charge_error?: string | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["voucher_billing_events"]["Insert"]>
        Relationships: []
      }
      business_admins: {
        Row: { id: string; business_id: string; email: string; user_id: string | null; role: string; invited_at: string; accepted_at: string | null }
        Insert: { id?: string; business_id: string; email: string; user_id?: string | null; role?: string; invited_at?: string; accepted_at?: string | null }
        Update: Partial<Database["public"]["Tables"]["business_admins"]["Insert"]>
        Relationships: []
      }
      affiliates: {
        Row: { id: string; name: string; email: string | null; phone: string | null; pix_key: string | null; code: string; panel_token: string; commission_rate: number; commission_months: number; active: boolean; notes: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; email?: string | null; phone?: string | null; pix_key?: string | null; code: string; commission_rate?: number; commission_months?: number; active?: boolean; notes?: string | null; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["affiliates"]["Insert"]>
        Relationships: []
      }
      affiliate_referrals: {
        Row: { id: string; affiliate_id: string; referred_user_id: string | null; status: string; subscribed_at: string | null; commission_until: string | null; stripe_subscription_id: string | null; created_at: string }
        Insert: { id?: string; affiliate_id: string; referred_user_id?: string | null; status?: string; subscribed_at?: string | null; commission_until?: string | null; stripe_subscription_id?: string | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["affiliate_referrals"]["Insert"]>
        Relationships: []
      }
      affiliate_commissions: {
        Row: { id: string; affiliate_id: string; affiliate_referral_id: string | null; amount_cents: number; base_amount_cents: number; stripe_invoice_id: string | null; status: string; paid_at: string | null; created_at: string }
        Insert: { id?: string; affiliate_id: string; affiliate_referral_id?: string | null; amount_cents: number; base_amount_cents: number; stripe_invoice_id?: string | null; status?: string; paid_at?: string | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["affiliate_commissions"]["Insert"]>
        Relationships: []
      }
      bonus_links: {
        Row: { id: string; code: string; label: string | null; kind: string; plan_id: string; max_uses: number | null; uses: number; expires_at: string | null; active: boolean; created_at: string }
        Insert: { id?: string; code: string; label?: string | null; kind: string; plan_id?: string; max_uses?: number | null; uses?: number; expires_at?: string | null; active?: boolean; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["bonus_links"]["Insert"]>
        Relationships: []
      }
      bonus_redemptions: {
        Row: { id: string; bonus_link_id: string; user_id: string; granted_until: string | null; created_at: string }
        Insert: { id?: string; bonus_link_id: string; user_id: string; granted_until?: string | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["bonus_redemptions"]["Insert"]>
        Relationships: []
      }
      lead_tags: {
        Row: { id: string; business_id: string; name: string; color: string; created_at: string }
        Insert: { id?: string; business_id: string; name: string; color?: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["lead_tags"]["Insert"]>
        Relationships: []
      }
      lead_tag_assignments: {
        Row: { tag_id: string; lead_id: string }
        Insert: { tag_id: string; lead_id: string }
        Update: Partial<Database["public"]["Tables"]["lead_tag_assignments"]["Insert"]>
        Relationships: []
      }
      lead_lists: {
        Row: { id: string; business_id: string; name: string; motivo: string; kind: string; remind_after_days: number | null; created_at: string }
        Insert: { id?: string; business_id: string; name: string; motivo: string; kind?: string; remind_after_days?: number | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["lead_lists"]["Insert"]>
        Relationships: []
      }
      lead_list_members: {
        Row: { list_id: string; lead_id: string; added_at: string; contacted_at: string | null }
        Insert: { list_id: string; lead_id: string; added_at?: string; contacted_at?: string | null }
        Update: Partial<Database["public"]["Tables"]["lead_list_members"]["Insert"]>
        Relationships: []
      }
      gift_settings: {
        Row: { business_id: string; enabled: boolean; art_url: string | null; art_urls: string[]; art_theme: string; suggested_values: number[] | null; allow_custom_value: boolean; min_value_cents: number; message: string | null; updated_at: string }
        Insert: { business_id: string; enabled?: boolean; art_url?: string | null; art_urls?: string[]; art_theme?: string; suggested_values?: number[] | null; allow_custom_value?: boolean; min_value_cents?: number; message?: string | null; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["gift_settings"]["Insert"]>
        Relationships: []
      }
      gift_cards: {
        Row: { id: string; business_id: string; code: string; value_cents: number; from_name: string | null; to_name: string | null; message: string | null; buyer_whatsapp: string | null; status: string; created_at: string; paid_at: string | null; used_at: string | null; liberado_por: string | null; usado_por: string | null }
        Insert: { id?: string; business_id: string; code: string; value_cents: number; from_name?: string | null; to_name?: string | null; message?: string | null; buyer_whatsapp?: string | null; status?: string; created_at?: string; paid_at?: string | null; used_at?: string | null; liberado_por?: string | null; usado_por?: string | null }
        Update: Partial<Database["public"]["Tables"]["gift_cards"]["Insert"]>
        Relationships: []
      }
      reservas_config: {
        Row: { business_id: string; dias: number[]; abre: string; fecha: string; intervalo_min: number; capacidade: number | null; max_pessoas: number; dias_a_frente: number; antecedencia_min: number; aviso: string | null; datas_fechadas: string[]; fechar_feriados: boolean; updated_at: string }
        Insert: { business_id: string; dias?: number[]; abre?: string; fecha?: string; intervalo_min?: number; capacidade?: number | null; max_pessoas?: number; dias_a_frente?: number; antecedencia_min?: number; aviso?: string | null; datas_fechadas?: string[]; fechar_feriados?: boolean; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["reservas_config"]["Insert"]>
        Relationships: []
      }
      reservas: {
        Row: { id: string; business_id: string; nome: string; whatsapp: string | null; data: string; hora: string; pessoas: number; obs: string | null; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; nome: string; whatsapp?: string | null; data: string; hora: string; pessoas: number; obs?: string | null; status?: string; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["reservas"]["Insert"]>
        Relationships: []
      }
      leads: {
        Row: { id: string; business_id: string; whatsapp: string; name: string | null; source: string; status: string; temperature: number; summary: string | null; next_action: Json; notes: string | null; interests: string[]; visitor_session_id: string | null; last_activity_at: string; analyzed_at: string | null; origin: string | null; aceite_mensagens: boolean; aceite_em: string | null; aniversario_dia: number | null; aniversario_mes: number | null; cartao_token: string; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; whatsapp: string; name?: string | null; source?: string; status?: string; temperature?: number; summary?: string | null; next_action?: Json; notes?: string | null; interests?: string[]; visitor_session_id?: string | null; last_activity_at?: string; analyzed_at?: string | null; origin?: string | null; aceite_mensagens?: boolean; aceite_em?: string | null; aniversario_dia?: number | null; aniversario_mes?: number | null; cartao_token?: string; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["leads"]["Insert"]>
        Relationships: []
      }
      lead_visitas: {
        Row: { id: string; business_id: string; lead_id: string; origem: string; created_at: string }
        Insert: { id?: string; business_id: string; lead_id: string; origem: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["lead_visitas"]["Insert"]>
        Relationships: []
      }
      clube_config: {
        Row: { business_id: string; ativo: boolean; nome: string; usos_mes: number; dias: number[]; hora_inicio: string | null; hora_fim: string | null; datas_bloqueadas: string[]; regras: string | null; updated_at: string }
        Insert: { business_id: string; ativo?: boolean; nome?: string; usos_mes?: number; dias?: number[]; hora_inicio?: string | null; hora_fim?: string | null; datas_bloqueadas?: string[]; regras?: string | null; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["clube_config"]["Insert"]>
        Relationships: []
      }
      clube_membros: {
        Row: { id: string; business_id: string; lead_id: string; origem: string; valido_ate: string | null; status: string; created_at: string }
        Insert: { id?: string; business_id: string; lead_id: string; origem?: string; valido_ate?: string | null; status?: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["clube_membros"]["Insert"]>
        Relationships: []
      }
      clube_usos: {
        Row: { id: string; business_id: string; membro_id: string; atendente: string; prato: string | null; valor: number; mesa: string | null; created_at: string }
        Insert: { id?: string; business_id: string; membro_id: string; atendente: string; prato?: string | null; valor?: number; mesa?: string | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["clube_usos"]["Insert"]>
        Relationships: []
      }
      fidelidade_config: {
        Row: { business_id: string; ativo: boolean; pontos_por_visita: number; updated_at: string }
        Insert: { business_id: string; ativo?: boolean; pontos_por_visita?: number; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["fidelidade_config"]["Insert"]>
        Relationships: []
      }
      fidelidade_premios: {
        Row: { id: string; business_id: string; nome: string; pontos: number; ativo: boolean; created_at: string }
        Insert: { id?: string; business_id: string; nome: string; pontos: number; ativo?: boolean; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["fidelidade_premios"]["Insert"]>
        Relationships: []
      }
      fidelidade_movimentos: {
        Row: { id: string; business_id: string; lead_id: string; pontos: number; tipo: string; premio: string | null; atendente: string; created_at: string }
        Insert: { id?: string; business_id: string; lead_id: string; pontos: number; tipo: string; premio?: string | null; atendente: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["fidelidade_movimentos"]["Insert"]>
        Relationships: []
      }
      lead_envios: {
        Row: { id: string; business_id: string; lead_id: string; fase: string; created_at: string }
        Insert: { id?: string; business_id: string; lead_id: string; fase: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["lead_envios"]["Insert"]>
        Relationships: []
      }
      inspire_theme_photos: {
        Row: { theme_id: string; photos: Json; title_style: string; updated_at: string; label: string | null; custom: boolean }
        Insert: { theme_id: string; photos?: Json; title_style?: string; updated_at?: string; label?: string | null; custom?: boolean }
        Update: Partial<Database["public"]["Tables"]["inspire_theme_photos"]["Insert"]>
        Relationships: []
      }
      visitor_sessions: {
        Row: { business_id: string; device: string | null; id: string; intent: string | null; last_seen_at: string; referrer: string | null; source: string | null; started_at: string }
        Insert: { business_id: string; device?: string | null; id?: string; intent?: string | null; last_seen_at?: string; referrer?: string | null; source?: string | null; started_at?: string }
        Update: Partial<Database["public"]["Tables"]["visitor_sessions"]["Insert"]>
        Relationships: []
      }
      referral_codes: {
        Row: { user_id: string; code: string; created_at: string }
        Insert: { user_id: string; code: string; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["referral_codes"]["Insert"]>
        Relationships: []
      }
      notifications: {
        Row: { id: string; user_id: string; kind: string; title: string; body: string | null; celebrate: boolean; seen_at: string | null; created_at: string }
        Insert: { id?: string; user_id: string; kind: string; title: string; body?: string | null; celebrate?: boolean; seen_at?: string | null; created_at?: string }
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>
        Relationships: []
      }
      ai_status: {
        Row: { id: number; sem_credito_desde: string | null; ultima_falha_em: string | null; updated_at: string }
        Insert: { id?: number; sem_credito_desde?: string | null; ultima_falha_em?: string | null; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["ai_status"]["Insert"]>
        Relationships: []
      }
      orbi_learnings: {
        Row: { id: string; business_id: string; pergunta: string; sugestao: string | null; status: string; vezes: number; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; pergunta: string; sugestao?: string | null; status?: string; vezes?: number; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["orbi_learnings"]["Insert"]>
        Relationships: []
      }
      referral_bonus_bank: { Row: { user_id: string; meses: number; updated_at: string }; Insert: { user_id: string; meses?: number; updated_at?: string }; Update: Partial<Database["public"]["Tables"]["referral_bonus_bank"]["Insert"]>; Relationships: [] }
      referrals: {
        Row: { id: string; referrer_user_id: string; referred_user_id: string; code: string; status: string; subscribed_at: string | null; credit_after: string | null; credited_at: string | null; stripe_subscription_id: string | null; aplicado_como: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; aplicado_como?: string | null; referrer_user_id: string; referred_user_id: string; code: string; status?: string; subscribed_at?: string | null; credit_after?: string | null; credited_at?: string | null; stripe_subscription_id?: string | null; created_at?: string; updated_at?: string }
        Update: Partial<Database["public"]["Tables"]["referrals"]["Insert"]>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      referral_public_info: {
        Args: { p_code: string }
        Returns: { nome: string; logo_url: string | null }[]
      }
      iniciar_teste_gratis: {
        Args: Record<string, never>
        Returns: string | null
      }
      minhas_indicacoes: {
        Args: Record<string, never>
        Returns: { nome: string; status: string; assinatura: string | null; created_at: string; credited_at: string | null }[]
      }
      get_or_create_referral_code: {
        Args: Record<string, never>
        Returns: string
      }
      register_referral: {
        Args: { p_code: string }
        Returns: undefined
      }
      referral_mark_subscribed: {
        Args: { p_user_id: string; p_stripe_subscription_id: string }
        Returns: undefined
      }
      process_referral_credits: {
        Args: Record<string, never>
        Returns: number
      }
      registrar_status_ia: {
        Args: { p_sem_credito: boolean }
        Returns: undefined
      }
      consumir_ia: {
        Args: { p_business_id: string; p_kind: string }
        Returns: { permitido: boolean; usado: number; limite: number; restante: number }
      }
      uso_ia: {
        Args: { p_business_id: string }
        Returns: { conteudo_usado: number; conteudo_limite: number; chat_usado: number; chat_limite: number }
      }
      business_progress: {
        Args: { p_business_id: string }
        Returns: Record<string, boolean>
      }
      is_super_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      master_list_businesses: {
        Args: Record<string, never>
        Returns: { business_id: string; name: string; slug: string; owner_id: string; owner_email: string; created_at: string; plan_id: string | null; sub_status: string | null; billing_cycle: string | null; trial_ends_at: string | null; active_boxes: number; content_items: number; total_visits: number; total_clicks: number; total_conversations: number; tour_completed: boolean }[]
      }
      master_metrics: {
        Args: Record<string, never>
        Returns: Record<string, number>
      }
      master_set_subscription: {
        Args: { p_owner_id: string; p_plan_id: string; p_status: string }
        Returns: undefined
      }
      owner_has_feature: {
        Args: { p_owner_id: string; p_feature: string }
        Returns: boolean
      }
      affiliate_panel_summary: {
        Args: { p_token: string }
        Returns: Json
      }
      affiliate_panel_sales: {
        Args: { p_token: string }
        Returns: { referral_id: string; plano: string; ciclo: string; status: string; comprou_em: string | null; comissao_ate: string | null; comissao_total_cents: number; cobrancas: number }[]
      }
      affiliate_panel_monthly: {
        Args: { p_token: string }
        Returns: { mes: string; total_cents: number; lancamentos: number }[]
      }
      register_affiliate_click: {
        Args: { p_code: string }
        Returns: undefined
      }
      lead_segments: {
        Args: { p_business_id: string }
        Returns: Json
      }
      update_lead_tag: {
        Args: { p_tag_id: string; p_name: string; p_color: string }
        Returns: undefined
      }
      delete_lead_tag: {
        Args: { p_tag_id: string }
        Returns: undefined
      }
      create_lead_tag: {
        Args: { p_business_id: string; p_name: string; p_color?: string }
        Returns: string
      }
      toggle_lead_tag: {
        Args: { p_tag_id: string; p_lead_id: string; p_on: boolean }
        Returns: undefined
      }
      list_lead_tags: {
        Args: { p_business_id: string }
        Returns: { id: string; name: string; color: string; total: number; do_orbibox: number; externos: number }[]
      }
      leads_by_tag: {
        Args: { p_tag_id: string }
        Returns: Json
      }
      update_lead_list: {
        Args: { p_list_id: string; p_name: string; p_motivo: string }
        Returns: undefined
      }
      create_lead_list: {
        Args: { p_business_id: string; p_name: string; p_motivo: string; p_kind?: string; p_remind_after_days?: number | null }
        Returns: string
      }
      bulk_import_to_list: {
        Args: { p_list_id: string; p_contacts: Json; p_tag_ids?: string[] }
        Returns: number
      }
      list_lead_lists: {
        Args: { p_business_id: string }
        Returns: { id: string; name: string; motivo: string; kind: string; remind_after_days: number | null; total: number; vencidos: number; created_at: string }[]
      }
      get_lead_list: {
        Args: { p_list_id: string }
        Returns: Json
      }
      mark_list_member_contacted: {
        Args: { p_list_id: string; p_lead_id: string }
        Returns: undefined
      }
      add_manual_lead: {
        Args: { p_business_id: string; p_whatsapp: string; p_name?: string | null; p_note?: string | null }
        Returns: string
      }
      create_gift_card: {
        Args: { p_business_id: string; p_value_cents: number; p_from: string; p_to: string; p_message: string; p_whatsapp: string }
        Returns: Json
      }
      convite_criar: { Args: { p_voucher_id: string; p_itens: Json; p_gerar: number }; Returns: Json }
      convite_ativar: { Args: { p_voucher_id: string; p_codigo: string; p_modo: string; p_whatsapp: string | null; p_dispositivo: string; p_ip?: string | null }; Returns: Json }
      convite_falha: { Args: { p_voucher_id: string; p_codigo: string; p_motivo: string; p_ip: string }; Returns: Json }
      convite_falhas_ip: { Args: { p_ip: string; p_minutos: number }; Returns: number }
      convite_liberar: { Args: { p_convite_id: string }; Returns: Json }
      convite_cancelar: { Args: { p_convite_id: string }; Returns: Json }
      create_gift_card_v3: {
        Args: { p_business_id: string; p_value_cents: number; p_from: string; p_to: string; p_message: string; p_whatsapp: string; p_theme: string | null; p_foto: string | null }
        Returns: Json
      }
      create_gift_card_v2: {
        Args: { p_business_id: string; p_value_cents: number; p_from: string; p_to: string; p_message: string; p_whatsapp: string; p_theme: string | null }
        Returns: Json
      }
      reserva_ocupacao: {
        Args: { p_business: string; p_data: string }
        Returns: Json
      }
      criar_reserva: {
        Args: { p_business: string; p_nome: string; p_whatsapp: string; p_data: string; p_hora: string; p_pessoas: number; p_obs: string }
        Returns: Json
      }
      get_gift_card: {
        Args: { p_code: string }
        Returns: Json
      }
      upsert_lead: {
        Args: { p_business_id: string; p_whatsapp: string; p_name?: string | null; p_source?: string; p_session_id?: string | null; p_interest?: string | null }
        Returns: string | null
      }
      cadastro_qr: {
        Args: { p_business_id: string; p_whatsapp: string; p_name: string; p_origem: string; p_aceite: boolean; p_dia?: number | null; p_mes?: number | null }
        Returns: Json
      }
      ciclo_clientes: {
        Args: { p_business_id: string }
        Returns: Json
      }
      clube_motivo: {
        Args: { p_business_id: string; p_membro_id: string }
        Returns: string | null
      }
      clube_usar: {
        Args: { p_business_id: string; p_membro_id: string; p_atendente: string; p_prato?: string | null; p_valor?: number; p_mesa?: string | null }
        Returns: Json
      }
      fidelidade_creditar: {
        Args: { p_business_id: string; p_lead_id: string; p_atendente: string }
        Returns: Json
      }
      fidelidade_resgatar: {
        Args: { p_business_id: string; p_lead_id: string; p_premio_id: string; p_atendente: string }
        Returns: Json
      }
      balcao_buscar: {
        Args: { p_business_id: string; p_busca: string }
        Returns: Json
      }
      cartao_publico: {
        Args: { p_token: string }
        Returns: Json
      }
      marcar_saida: {
        Args: { p_lead_id: string }
        Returns: boolean
      }
      registrar_envio: {
        Args: { p_lead_id: string; p_fase: string }
        Returns: boolean
      }
      lead_context: {
        Args: { p_lead_id: string }
        Returns: Json
      }
      link_conversation_lead: {
        Args: { p_conversation_id: string }
        Returns: string | null
      }
      grant_affiliate_referred_bonus: {
        Args: { p_user_id: string; p_billing_cycle: string }
        Returns: boolean
      }
      register_affiliate_referral: {
        Args: { p_code: string }
        Returns: boolean
      }
      redeem_bonus_link: {
        Args: { p_code: string }
        Returns: Json
      }
      master_list_affiliates: {
        Args: Record<string, never>
        Returns: { id: string; name: string; email: string | null; phone: string | null; pix_key: string | null; code: string; panel_token: string; commission_rate: number; commission_months: number; active: boolean; indicados: number; assinantes: number; comissao_pendente_cents: number; comissao_paga_cents: number; created_at: string }[]
      }
      claim_voucher: {
        Args: { p_voucher_id: string; p_visitor_name: string | null; p_visitor_whatsapp: string | null }
        Returns: { code: string; expires_at: string | null; title: string; discount_type: string; discount_value: number }[]
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
