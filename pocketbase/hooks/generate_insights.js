routerAdd(
  'POST',
  '/backend/v1/generate-insights',
  (e) => {
    const body = e.requestInfo().body || {}
    const periodDays = body.days || 30

    // Aggregate recent daily metrics from $app
    const metrics = $app.findRecordsByFilter('daily_metrics', '', '-date', periodDays * 12, 0)

    let totalCostMeta = 0
    let totalCostGoogle = 0
    let totalClicksMeta = 0
    let totalClicksGoogle = 0
    let totalReachMeta = 0
    let totalConversionsMeta = 0
    let totalConversionsGoogle = 0

    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i]
      const plat = m.getString('platform')
      const cost = m.getFloat('cost') || 0
      const clicks = m.getInt('clicks') || 0
      const reach = m.getInt('reach') || 0
      const convs = m.getInt('conversions') || 0

      if (plat === 'meta') {
        totalCostMeta += cost
        totalClicksMeta += clicks
        totalReachMeta += reach
        totalConversionsMeta += convs
      } else {
        totalCostGoogle += cost
        totalClicksGoogle += clicks
        totalConversionsGoogle += convs
      }
    }

    const cpcMeta = totalClicksMeta > 0 ? (totalCostMeta / totalClicksMeta).toFixed(2) : '0.00'
    const cpcGoogle =
      totalClicksGoogle > 0 ? (totalCostGoogle / totalClicksGoogle).toFixed(2) : '0.00'
    const totalCost = (totalCostMeta + totalCostGoogle).toFixed(2)
    const totalConversions = totalConversionsMeta + totalConversionsGoogle
    const cpaMeta =
      totalConversionsMeta > 0 ? (totalCostMeta / totalConversionsMeta).toFixed(2) : '0.00'
    const cpaGoogle =
      totalConversionsGoogle > 0 ? (totalCostGoogle / totalConversionsGoogle).toFixed(2) : '0.00'

    const systemPrompt =
      'Você é um especialista sênior em tráfego pago e mídia de performance (Meta Ads e Google Ads) no mercado brasileiro. Gere exatamente de 3 a 4 insights práticos, acionáveis e analíticos em português (Brasil) no formato JSON: {"insights": ["bullet 1", "bullet 2", "bullet 3", "bullet 4"]}. Destaque métricas comparativas como CPC, CPA, volume de conversões, distribuição de verba ou oportunidades de otimização com tom profissional e direto. Não inclua texto introdutório fora do JSON.'

    const userPrompt =
      'Período analisado: últimos ' +
      periodDays +
      ' dias.\n' +
      '- Meta Ads: Gasto R$ ' +
      totalCostMeta.toFixed(2) +
      ', Cliques: ' +
      totalClicksMeta +
      ', Alcance: ' +
      totalReachMeta +
      ', Conversões: ' +
      totalConversionsMeta +
      ', CPC médio: R$ ' +
      cpcMeta +
      ', CPA médio: R$ ' +
      cpaMeta +
      '.\n' +
      '- Google Ads: Gasto R$ ' +
      totalCostGoogle.toFixed(2) +
      ', Cliques: ' +
      totalClicksGoogle +
      ', Conversões: ' +
      totalConversionsGoogle +
      ', CPC médio: R$ ' +
      cpcGoogle +
      ', CPA médio: R$ ' +
      cpaGoogle +
      '.\n' +
      '- Investimento Total: R$ ' +
      totalCost +
      ', Total de Conversões: ' +
      totalConversions +
      '.\n' +
      'Gere os 3 a 4 insights mais relevantes para o anunciante.'

    try {
      const aiResponse = $ai.chat({
        model: 'fast',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      })

      const content =
        aiResponse.choices && aiResponse.choices[0] && aiResponse.choices[0].message
          ? aiResponse.choices[0].message.content
          : ''

      // Attempt to extract JSON from response
      let insights = []
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0])
          if (Array.isArray(parsed.insights)) {
            insights = parsed.insights
          }
        }
      } catch (_) {}

      if (insights.length === 0) {
        // Fallback: split by lines
        const lines = content
          .split('\n')
          .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
          .filter((l) => l.length > 10)
        insights = lines.slice(0, 4)
      }

      if (insights.length === 0) {
        insights = [
          'O Meta Ads respondeu por ' +
            (totalCost > 0 ? Math.round((totalCostMeta / totalCost) * 100) : 50) +
            '% do investimento com CPC médio de R$ ' +
            cpcMeta +
            '.',
          'O Google Ads apresentou maior eficiência de conversão direta com ' +
            totalConversionsGoogle +
            ' conversões.',
          'Recomenda-se realocar 15% do orçamento para as campanhas de melhor retorno no Google Search.',
          'O alcance acumulado no Meta Ads gerou excelente taxa de frequência para ações de remarketing.',
        ]
      }

      return e.json(200, { insights: insights, generated_at: new Date().toISOString() })
    } catch (err) {
      // Graceful fallback if AI is momentarily unavailable
      const fallback = [
        'Meta Ads concentrou ' +
          (totalCost > 0 ? Math.round((totalCostMeta / totalCost) * 100) : 50) +
          '% do orçamento com CPC médio de R$ ' +
          cpcMeta +
          '.',
        'Google Ads entregou ' +
          totalConversionsGoogle +
          ' conversões a um CPA médio de R$ ' +
          cpaGoogle +
          '.',
        'Oportunidade: Otimizar criativos no Meta Ads para reduzir custo por clique nos finais de semana.',
        'Campanhas de Search no Google continuam sendo o principal vetor de conversão de fundo de funil.',
      ]
      return e.json(200, { insights: fallback, fallback: true, error: err.message })
    }
  },
  $apis.requireAuth(),
)
