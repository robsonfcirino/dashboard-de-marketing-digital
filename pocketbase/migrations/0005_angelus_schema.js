migrate(
  (app) => {
    // 1. Add fields to campaigns
    const campaignsCol = app.findCollectionByNameOrId('campaigns')
    if (!campaignsCol.fields.getByName('estado')) {
      campaignsCol.fields.add(new TextField({ name: 'estado', required: false, max: 20 }))
    }
    if (!campaignsCol.fields.getByName('conjunto_anuncios')) {
      campaignsCol.fields.add(
        new TextField({ name: 'conjunto_anuncios', required: false, max: 250 }),
      )
    }
    if (!campaignsCol.fields.getByName('anuncio')) {
      campaignsCol.fields.add(new TextField({ name: 'anuncio', required: false, max: 250 }))
    }
    if (!campaignsCol.fields.getByName('tipo_campanha')) {
      campaignsCol.fields.add(new TextField({ name: 'tipo_campanha', required: false, max: 100 }))
    }
    if (!campaignsCol.fields.getByName('status_campanha')) {
      campaignsCol.fields.add(new TextField({ name: 'status_campanha', required: false, max: 100 }))
    }
    if (!campaignsCol.fields.getByName('observacao')) {
      campaignsCol.fields.add(new TextField({ name: 'observacao', required: false, max: 500 }))
    }
    app.save(campaignsCol)

    // 2. Add fields to daily_metrics
    const metricsCol = app.findCollectionByNameOrId('daily_metrics')
    if (!metricsCol.fields.getByName('visualizacoes_lp')) {
      metricsCol.fields.add(new NumberField({ name: 'visualizacoes_lp', required: false, min: 0 }))
    }
    if (!metricsCol.fields.getByName('conversas_iniciadas')) {
      metricsCol.fields.add(
        new NumberField({ name: 'conversas_iniciadas', required: false, min: 0 }),
      )
    }
    if (!metricsCol.fields.getByName('interacoes')) {
      metricsCol.fields.add(new NumberField({ name: 'interacoes', required: false, min: 0 }))
    }
    if (!metricsCol.fields.getByName('frequencia')) {
      metricsCol.fields.add(new NumberField({ name: 'frequencia', required: false, min: 0 }))
    }
    app.save(metricsCol)

    // 3. Create metas collection
    try {
      app.findCollectionByNameOrId('metas')
    } catch (_) {
      const metasCol = new Collection({
        name: 'metas',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'plataforma',
            type: 'select',
            required: true,
            values: ['meta', 'google'],
            maxSelect: 1,
          },
          { name: 'objetivo_tipo', type: 'text', required: true, max: 150 },
          { name: 'metrica_principal', type: 'text', required: true, max: 100 },
          { name: 'meta_valor', type: 'number', required: true, min: 0 },
          { name: 'unidade', type: 'text', required: true, max: 20 },
          { name: 'observacao', type: 'text', required: false, max: 300 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_metas_plataforma ON metas (plataforma)',
          'CREATE INDEX idx_metas_objetivo ON metas (objetivo_tipo)',
        ],
      })
      app.save(metasCol)
    }
  },
  (app) => {
    try {
      const metasCol = app.findCollectionByNameOrId('metas')
      app.delete(metasCol)
    } catch (_) {}
  },
)
