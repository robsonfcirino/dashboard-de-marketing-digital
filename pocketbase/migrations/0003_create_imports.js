migrate(
  (app) => {
    const collection = new Collection({
      name: 'imports',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'filename', type: 'text', required: true },
        {
          name: 'platform',
          type: 'select',
          required: true,
          values: ['meta', 'google'],
          maxSelect: 1,
        },
        { name: 'rows_imported', type: 'number', required: false, min: 0 },
        { name: 'rows_skipped', type: 'number', required: false, min: 0 },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['processando', 'concluido', 'erro'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_imports_created ON imports (created DESC)'],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('imports')
      app.delete(collection)
    } catch (_) {}
  },
)
