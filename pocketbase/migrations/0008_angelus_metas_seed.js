migrate(
  (app) => {
    const metasCol = app.findCollectionByNameOrId('metas')

    const defaultMetas = [
      {
        plataforma: 'meta',
        objetivo_tipo: 'Alcance',
        metrica_principal: 'CPM',
        meta_valor: 35,
        unidade: 'R$',
        observacao: 'Distribuição.',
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
        observacao: 'Conversa iniciada.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Pesquisa',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Conversão de lead/cadastro.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Display',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Ajustar conforme histórico.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Geração de demanda',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Ajustar conforme histórico.',
      },
      {
        plataforma: 'google',
        objetivo_tipo: 'Performance Max',
        metrica_principal: 'Custo por conversão',
        meta_valor: 50,
        unidade: 'R$',
        observacao: 'Ajustar conforme histórico.',
      },
    ]

    for (let i = 0; i < defaultMetas.length; i++) {
      const item = defaultMetas[i]
      try {
        const records = app.findRecordsByFilter(
          'metas',
          `plataforma = '${item.plataforma}' && objetivo_tipo = '${item.objetivo_tipo}'`,
          '',
          1,
          0,
        )
        if (!records || records.length === 0) {
          const record = new Record(metasCol)
          record.set('plataforma', item.plataforma)
          record.set('objetivo_tipo', item.objetivo_tipo)
          record.set('metrica_principal', item.metrica_principal)
          record.set('meta_valor', item.meta_valor)
          record.set('unidade', item.unidade)
          record.set('observacao', item.observacao)
          app.save(record)
        }
      } catch (_) {
        const record = new Record(metasCol)
        record.set('plataforma', item.plataforma)
        record.set('objetivo_tipo', item.objetivo_tipo)
        record.set('metrica_principal', item.metrica_principal)
        record.set('meta_valor', item.meta_valor)
        record.set('unidade', item.unidade)
        record.set('observacao', item.observacao)
        app.save(record)
      }
    }
  },
  (app) => {
    // Revert / Down migration
  },
)
