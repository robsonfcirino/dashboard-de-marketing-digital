migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    // 1. Seed demo user (admin@pulsodigital.com.br / admin123) and fallback user
    const emailsToSeed = [
      { email: 'admin@pulsodigital.com.br', pass: 'admin123', name: 'Gestor de Tráfego' },
      { email: 'robsonfcirino@gmail.com', pass: 'Skip@Pass', name: 'Robson Cirino' },
    ]

    for (const item of emailsToSeed) {
      try {
        app.findAuthRecordByEmail('_pb_users_auth_', item.email)
      } catch (_) {
        const userRecord = new Record(users)
        userRecord.setEmail(item.email)
        userRecord.setPassword(item.pass)
        userRecord.setVerified(true)
        userRecord.set('name', item.name)
        app.save(userRecord)
      }
    }

    // 2. Seed initial campaigns and realistic daily metrics for Meta & Google
    const campaignsCol = app.findCollectionByNameOrId('campaigns')
    const metricsCol = app.findCollectionByNameOrId('daily_metrics')
    const importsCol = app.findCollectionByNameOrId('imports')

    const sampleCampaigns = [
      {
        name: '[Meta] Conversões - Remarketing Black Friday',
        platform: 'meta',
        status: 'ativa',
        objective: 'Conversão de Vendas',
      },
      {
        name: '[Meta] Topo de Funil - Vídeo Reels & Stories',
        platform: 'meta',
        status: 'ativa',
        objective: 'Alcance & Engajamento',
      },
      {
        name: '[Meta] Captação de Leads - E-book Growth 2025',
        platform: 'meta',
        status: 'pausada',
        objective: 'Geração de Leads',
      },
      {
        name: '[Google] Search - Marca & Institucional',
        platform: 'google',
        status: 'ativa',
        objective: 'Tráfego de Qualidade',
      },
      {
        name: '[Google] Search - Palavras-chave Fundo de Funil',
        platform: 'google',
        status: 'ativa',
        objective: 'Vendas Diretas',
      },
      {
        name: '[Google] Performance Max - Catálogo de Produtos',
        platform: 'google',
        status: 'ativa',
        objective: 'Maximize Conversions',
      },
    ]

    const createdCampaigns = []

    for (const cData of sampleCampaigns) {
      let campRecord
      try {
        campRecord = app.findFirstRecordByData('campaigns', 'name', cData.name)
      } catch (_) {
        campRecord = new Record(campaignsCol)
        campRecord.set('name', cData.name)
        campRecord.set('platform', cData.platform)
        campRecord.set('status', cData.status)
        campRecord.set('objective', cData.objective)
        campRecord.set('start_date', '2024-10-01 00:00:00.000Z')
        app.save(campRecord)
      }
      createdCampaigns.push(campRecord)
    }

    // Generate 45 days of daily metrics up to today
    const now = new Date()
    for (let i = 45; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = d.toISOString().slice(0, 10) + ' 00:00:00.000Z'

      // Day of week seasonality factor (weekends vs weekdays)
      const dayOfWeek = d.getDay()
      const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.75 : 1.15

      for (const camp of createdCampaigns) {
        const isMeta = camp.get('platform') === 'meta'
        const campId = camp.id

        // Check if already seeded
        const existing = app.findRecordsByFilter(
          'daily_metrics',
          "campaign = '" + campId + "' && date = '" + dateStr + "'",
          '',
          1,
          0,
        )
        if (existing.length > 0) continue

        let baseCost = isMeta ? 140 : 190
        if (
          camp.get('name').includes('Remarketing') ||
          camp.get('name').includes('Search - Marca')
        ) {
          baseCost = isMeta ? 85 : 110
        } else if (
          camp.get('name').includes('Performance Max') ||
          camp.get('name').includes('Topo de Funil')
        ) {
          baseCost = isMeta ? 220 : 280
        }

        // Random jitter +/- 15%
        const jitter = 0.88 + Math.sin(i * 1.5 + (isMeta ? 2 : 5)) * 0.12
        const cost = Math.round(baseCost * weekendFactor * jitter * 100) / 100

        let impressions, reach, clicks, conversions
        if (isMeta) {
          // Meta has reach, CPM approx R$ 14 - R$ 22
          const cpm = 16.5 + Math.cos(i) * 2.5
          impressions = Math.round((cost / cpm) * 1000)
          reach = Math.round(impressions * (0.68 + Math.sin(i) * 0.05))
          const ctr = 0.016 + Math.sin(i * 0.8) * 0.004 // 1.6% CTR
          clicks = Math.max(1, Math.round(impressions * ctr))
          const cr = 0.038 + Math.cos(i) * 0.01
          conversions = Math.round(clicks * cr)
        } else {
          // Google has no reach (0), CPC approx R$ 2.10 - R$ 3.50
          const cpc = 2.45 + Math.sin(i * 0.5) * 0.45
          clicks = Math.max(1, Math.round(cost / cpc))
          const ctr = 0.048 + Math.cos(i * 0.7) * 0.012 // 4.8% CTR
          impressions = Math.round(clicks / ctr)
          reach = 0
          const cr = 0.065 + Math.sin(i) * 0.015
          conversions = Math.round(clicks * cr)
        }

        const metric = new Record(metricsCol)
        metric.set('campaign', campId)
        metric.set('date', dateStr)
        metric.set('platform', camp.get('platform'))
        metric.set('impressions', impressions)
        metric.set('reach', reach)
        metric.set('clicks', clicks)
        metric.set('cost', cost)
        metric.set('conversions', conversions)
        app.save(metric)
      }
    }

    // Seed sample imports record
    try {
      const existingImport = app.findFirstRecordByData(
        'imports',
        'filename',
        'relatorio_meta_ads_novembro_2024.xlsx',
      )
    } catch (_) {
      const imp1 = new Record(importsCol)
      imp1.set('filename', 'relatorio_meta_ads_novembro_2024.xlsx')
      imp1.set('platform', 'meta')
      imp1.set('rows_imported', 138)
      imp1.set('rows_skipped', 0)
      imp1.set('status', 'concluido')
      app.save(imp1)

      const imp2 = new Record(importsCol)
      imp2.set('filename', 'google_ads_export_diario_campanhas.xlsx')
      imp2.set('platform', 'google')
      imp2.set('rows_imported', 138)
      imp2.set('rows_skipped', 0)
      imp2.set('status', 'concluido')
      app.save(imp2)
    }
  },
  (app) => {
    // rollback optional cleanups
  },
)
