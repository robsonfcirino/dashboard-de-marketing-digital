migrate(
  (app) => {
    const campaignsCol = app.findCollectionByNameOrId('campaigns')

    const collection = new Collection({
      name: 'daily_metrics',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'campaign',
          type: 'relation',
          required: true,
          collectionId: campaignsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'date', type: 'date', required: true },
        {
          name: 'platform',
          type: 'select',
          required: true,
          values: ['meta', 'google'],
          maxSelect: 1,
        },
        { name: 'impressions', type: 'number', required: false, min: 0 },
        { name: 'reach', type: 'number', required: false, min: 0 },
        { name: 'clicks', type: 'number', required: false, min: 0 },
        { name: 'cost', type: 'number', required: false, min: 0 },
        { name: 'conversions', type: 'number', required: false, min: 0 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_daily_metrics_campaign_date ON daily_metrics (campaign, date)',
        'CREATE INDEX idx_daily_metrics_date ON daily_metrics (date)',
        'CREATE INDEX idx_daily_metrics_platform ON daily_metrics (platform)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('daily_metrics')
      app.delete(collection)
    } catch (_) {}
  },
)
