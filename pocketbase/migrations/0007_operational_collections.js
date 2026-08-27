migrate(
  (app) => {
    // 1. ANALISE_SEMANAL
    // Data da análise | Período analisado | Responsável | Estado | Canal | Tipo de campanha/objetivo | Problema / resultado | Diagnóstico | Hipótese | Evidência | Ação recomendada | Métrica de sucesso | Data de revisão | Resultado após ação
    if (!app.hasTable('analise_semanal')) {
      const analiseSemanal = new Collection({
        name: 'analise_semanal',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: '',
        deleteRule: '',
        fields: [
          { name: 'data_analise', type: 'date' },
          { name: 'periodo_analisado', type: 'text' },
          { name: 'responsavel', type: 'text' },
          { name: 'estado', type: 'text' },
          { name: 'canal', type: 'text' },
          { name: 'tipo_objetivo', type: 'text' },
          { name: 'problema_resultado', type: 'text' },
          { name: 'diagnostico', type: 'text' },
          { name: 'hipotese', type: 'text' },
          { name: 'evidencia', type: 'text' },
          { name: 'acao_recomendada', type: 'text' },
          { name: 'metrica_sucesso', type: 'text' },
          { name: 'data_revisao', type: 'date' },
          { name: 'resultado_apos_acao', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_analise_semanal_data ON analise_semanal (data_analise DESC)',
          'CREATE INDEX idx_analise_semanal_canal ON analise_semanal (canal)',
        ],
      })
      app.save(analiseSemanal)
    }

    // 2. DIAGNOSTICOS
    // Sintoma | Pergunta de investigação | Possíveis causas | Dados a verificar | Diagnóstico observado | Hipótese | Ação | Aprendizado
    if (!app.hasTable('diagnosticos')) {
      const diagnosticos = new Collection({
        name: 'diagnosticos',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: '',
        deleteRule: '',
        fields: [
          { name: 'sintoma', type: 'text', required: true },
          { name: 'pergunta_investigacao', type: 'text' },
          { name: 'possiveis_causas', type: 'text' },
          { name: 'dados_verificar', type: 'text' },
          { name: 'diagnostico_observado', type: 'text' },
          { name: 'hipotese', type: 'text' },
          { name: 'acao', type: 'text' },
          { name: 'aprendizado', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_diagnosticos_created ON diagnosticos (created DESC)'],
      })
      app.save(diagnosticos)
    }

    // 3. TESTES
    // ID teste | Data criação | Responsável | Tipo | Estado | Canal | Hipótese | Variável alterada | Métrica primária | Baseline | Meta | Início | Fim | Resultado | Conclusão | Próximo passo | Status
    if (!app.hasTable('testes')) {
      const testes = new Collection({
        name: 'testes',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: '',
        deleteRule: '',
        fields: [
          { name: 'id_teste', type: 'text' },
          { name: 'data_criacao', type: 'date' },
          { name: 'responsavel', type: 'text' },
          { name: 'tipo', type: 'text' },
          { name: 'estado', type: 'text' },
          { name: 'canal', type: 'text' },
          { name: 'hipotese', type: 'text' },
          { name: 'variavel_alterada', type: 'text' },
          { name: 'metrica_primaria', type: 'text' },
          { name: 'baseline', type: 'text' },
          { name: 'meta', type: 'text' },
          { name: 'data_inicio', type: 'date' },
          { name: 'data_fim', type: 'date' },
          { name: 'resultado', type: 'text' },
          { name: 'conclusao', type: 'text' },
          { name: 'proximo_passo', type: 'text' },
          { name: 'status', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_testes_status ON testes (status)',
          'CREATE INDEX idx_testes_created ON testes (created DESC)',
        ],
      })
      app.save(testes)
    }

    // 4. BENCHMARKS
    // Período | Estado | Canal | Tipo de campanha/objetivo | Investimento | Impressões | Cliques | Leads/conversões | Conversas | Custo principal | Observações
    if (!app.hasTable('benchmarks')) {
      const benchmarks = new Collection({
        name: 'benchmarks',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: '',
        deleteRule: '',
        fields: [
          { name: 'periodo', type: 'text' },
          { name: 'estado', type: 'text' },
          { name: 'canal', type: 'text' },
          { name: 'tipo_objetivo', type: 'text' },
          { name: 'investimento', type: 'number' },
          { name: 'impressoes', type: 'number' },
          { name: 'cliques', type: 'number' },
          { name: 'leads_conversoes', type: 'number' },
          { name: 'conversas', type: 'number' },
          { name: 'custo_principal', type: 'number' },
          { name: 'observacoes', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_benchmarks_canal ON benchmarks (canal)',
          'CREATE INDEX idx_benchmarks_created ON benchmarks (created DESC)',
        ],
      })
      app.save(benchmarks)
    }

    // 5. DESENV_GABI
    // Data | Período | Estado | Canal | Tipo de campanha/objetivo | O que aconteceu? | Por que aconteceu? | Dados que sustentam | Outras explicações | Ação recomendada | Revisão | Aprendizado
    if (!app.hasTable('desenv_gabi')) {
      const desenvGabi = new Collection({
        name: 'desenv_gabi',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: '',
        deleteRule: '',
        fields: [
          { name: 'data', type: 'date' },
          { name: 'periodo', type: 'text' },
          { name: 'estado', type: 'text' },
          { name: 'canal', type: 'text' },
          { name: 'tipo_objetivo', type: 'text' },
          { name: 'o_que_aconteceu', type: 'text' },
          { name: 'por_que_aconteceu', type: 'text' },
          { name: 'dados_sustentam', type: 'text' },
          { name: 'outras_explicacoes', type: 'text' },
          { name: 'acao_recomendada', type: 'text' },
          { name: 'revisao', type: 'text' },
          { name: 'aprendizado', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_desenv_gabi_data ON desenv_gabi (data DESC)',
          'CREATE INDEX idx_desenv_gabi_created ON desenv_gabi (created DESC)',
        ],
      })
      app.save(desenvGabi)
    }

    // 6. Ensure Metas has all default reference metas from METAS_OBJETIVOS
    // Reference targets from Angelus spreadsheet:
    // Meta:
    // Alcance -> CPM <= 35
    // Tráfego para LP -> Custo por visualização LP <= 3
    // Tráfego para WhatsApp -> Custo por conversa <= 12
    // Cadastro -> CPL <= 20
    // WhatsApp -> Custo por conversa <= 15
    // Google:
    // Pesquisa -> Custo por conversão <= 50
    // Display -> Custo por conversão <= 50
    // Geração de demanda -> Custo por conversão <= 50
    // Performance Max -> Custo por conversão <= 50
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
        // ignore
      }
    }
  },
  (app) => {
    const toDelete = ['analise_semanal', 'diagnosticos', 'testes', 'benchmarks', 'desenv_gabi']
    toDelete.forEach((colName) => {
      try {
        const col = app.findCollectionByNameOrId(colName)
        app.delete(col)
      } catch (_) {}
    })
  },
)
