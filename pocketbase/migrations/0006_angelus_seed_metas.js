migrate(
  (app) => {
    const metasCol = app.findCollectionByNameOrId('metas')

    // Initial goals reference from Angelus standard template
    const defaultMetas = [
      {
        plataforma: 'meta',
        objetivo_tipo: 'Alcance',
        metrica_principal: 'CPM',
        meta_valor: 35,
        unidade: 'R$',
        observacao: 'Distribuição e reconhecimento de marca.',
      },
      {
        plataforma: 'meta',
        objetivo_tipo: 'Tráfego para LP',
        metrica_principal: 'Custo por visualização LP',
        meta_valor: 3,
        unidade: 'R$',
        observacao: 'Chegada efetiva à landing page.',
      },
      {
        plataforma: 'meta',
        objetivo_tipo: 'Tráfego para WhatsApp',
        metrica_principal: 'Custo por conversa',
        meta_valor: 12,
        unidade: 'R$',
        observacao: 'Usar conversas iniciadas.',
      },
      {
        plataforma: 'meta',
        objetivo_tipo: 'Cadastro',
        metrica_principal: 'CPL',
        meta_valor: 20,
        unidade: 'R$',
        observacao: 'Formulário/cadastro enviado.',
      },
      {
        plataforma: 'meta',
        objetivo_tipo: 'WhatsApp',
        metrica_principal: 'Custo por conversa',
        meta_valor: 15,
        unidade: 'R$',
        observacao: 'Conversa iniciada diretamente.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Pesquisa',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Conversão de lead/cadastro em rede de pesquisa.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Display',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Ajustar conforme histórico de rede de display.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Geração de demanda',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Demand Gen campanhas multicanais.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Performance Max',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Campanhas automatizadas PMax.',
      },
    ]

    for (const m of defaultMetas) {
      const existing = app.findRecordsByFilter(
        'metas',
        "plataforma = '" + m.plataforma + "' && objetivo_tipo = '" + m.objetivo_tipo + "'",
        '',
        1,
        0,
      )
      if (existing.length === 0) {
        const record = new Record(metasCol)
        record.set('plataforma', m.plataforma)
        record.set('objetivo_tipo', m.objetivo_tipo)
        record.set('metrica_principal', m.metrica_principal)
        record.set('meta_valor', m.meta_valor)
        record.set('unidade', m.unidade)
        record.set('observacao', m.observacao)
        app.save(record)
      }
    }

    // Update existing sample campaigns with realistic Angelus fields
    try {
      const camps = app.findRecordsByFilter('campaigns', '', '', 100, 0)
      for (const c of camps) {
        const name = c.getString('name')
        if (c.getString('platform') === 'meta') {
          if (!c.getString('estado')) c.set('estado', 'PR')
          if (!c.getString('conjunto_anuncios'))
            c.set('conjunto_anuncios', 'Público Geral - Paraná')
          if (!c.getString('anuncio')) c.set('anuncio', 'Vídeo Institucional 01')
          if (name.includes('Leads') || name.includes('Captação')) {
            c.set('objective', 'Cadastro')
          } else if (name.includes('WhatsApp')) {
            c.set('objective', 'WhatsApp')
          } else if (name.includes('Topo')) {
            c.set('objective', 'Alcance')
          } else {
            c.set('objective', 'Tráfego para LP')
          }
          c.set('status_campanha', 'ACTIVE')
          app.save(c)
        } else {
          if (!c.getString('estado')) c.set('estado', 'PR')
          if (name.includes('Performance Max') || name.includes('Catálogo')) {
            c.set('tipo_campanha', 'Performance Max')
          } else if (name.includes('Display')) {
            c.set('tipo_campanha', 'Display')
          } else {
            c.set('tipo_campanha', 'Pesquisa')
          }
          c.set('status_campanha', 'Eligible')
          c.set('observacao', 'Conversão: Lead Formulário')
          app.save(c)
        }
      }
    } catch (_) {}

    // Update existing daily metrics with visualizacoes_lp, conversas_iniciadas, interacoes, frequencia
    try {
      const metrics = app.findRecordsByFilter('daily_metrics', '', '', 300, 0)
      for (const m of metrics) {
        const clicks = m.getInt('clicks')
        const reach = m.getInt('reach')
        const impressions = m.getInt('impressions')
        const conversions = m.getInt('conversions')
        const isMeta = m.getString('platform') === 'meta'

        if (isMeta) {
          if (m.getInt('visualizacoes_lp') === 0 && clicks > 0) {
            m.set('visualizacoes_lp', Math.round(clicks * 0.82))
          }
          if (m.getInt('conversas_iniciadas') === 0) {
            m.set('conversas_iniciadas', Math.max(0, Math.round(conversions * 0.6)))
          }
          if (m.getFloat('frequencia') === 0 && reach > 0) {
            m.set('frequencia', Math.round((impressions / reach) * 100) / 100)
          }
          app.save(m)
        } else {
          if (m.getInt('visualizacoes_lp') === 0 && clicks > 0) {
            m.set('visualizacoes_lp', Math.round(clicks * 0.88))
          }
          if (m.getInt('interacoes') === 0 && clicks > 0) {
            m.set('interacoes', Math.round(clicks * 1.05))
          }
          app.save(m)
        }
      }
    } catch (_) {}
  },
  (app) => {
    // cleanup
  },
)
