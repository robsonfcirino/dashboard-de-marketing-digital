migrate(
  (app) => {
    const collection = new Collection({
      name: 'campaigns',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true, max: 200 },
        {
          name: 'platform',
          type: 'select',
          required: true,
          values: ['meta', 'google'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['ativa', 'pausada', 'encerrada'],
          maxSelect: 1,
        },
        { name: 'objective', type: 'text', required: false, max: 200 },
        { name: 'start_date', type: 'date', required: false },
        { name: 'end_date', type: 'date', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_campaigns_platform ON campaigns (platform)',
        'CREATE INDEX idx_campaigns_status ON campaigns (status)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('campaigns')
      app.delete(collection)
    } catch (_) {}
  },
)
