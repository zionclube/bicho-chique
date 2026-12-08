export const categorias = ['banho', 'brinquedo', 'comestivel', 'acessorio', 'higiene'] as const
export type Categoria = (typeof categorias)[number]

export const categoriaLabel: Record<Categoria, string> = {
  banho: 'Banho',
  brinquedo: 'Brinquedo',
  comestivel: 'Comestível',
  acessorio: 'Acessório',
  higiene: 'Higiene',
}

export type Produto = {
  slug: string
  nome: string
  categoria: Categoria
  precoCentavos: number
  medida: string
  resumo: string
  descricao: string[]
  usadoNaLoja: boolean
  usoNaLoja?: string
}

export const produtos: Produto[] = [
  {
    slug: 'shampoo-neutro',
    nome: 'Shampoo neutro para cães e gatos',
    categoria: 'banho',
    precoCentavos: 4690,
    medida: '500 ml',
    resumo: 'Limpa o pelo do dia a dia sem perfume forte.',
    descricao: [
      'Shampoo de uso geral, com pH próximo ao da pele do cão e do gato. Tira poeira de passeio, lama e a oleosidade normal do pelo, sem corante e sem fragrância carregada.',
      'O frasco de 500 ml é o tamanho de balcão mais comum em pet shop de bairro. Em um cão de porte pequeno, a quantidade de uma moeda já cobre o corpo; porte grande pede perto de uma colher de sopa, diluída na mão molhada antes de espalhar.',
      'Enxágua até a água sair limpa. Shampoo que fica no pelo coça no dia seguinte. Não trata sarna, fungo nem alergia: nesses casos o banho medicamentoso vem da orientação do veterinário.',
    ],
    usadoNaLoja: true,
    usoNaLoja: 'Entra no banho comum, quando a ficha do pet não marca pele sensível.',
  },
  {
    slug: 'condicionador-hidratante',
    nome: 'Condicionador hidratante',
    categoria: 'banho',
    precoCentavos: 5290,
    medida: '500 ml',
    resumo: 'Fecha a cutícula do pelo e reduz o nó na secagem.',
    descricao: [
      'Condicionador para pelagem média e longa. Depois do shampoo, ele deixa o fio mais escorregadio, então o pente passa sem arrancar tanto pelo morto.',
      'Aplica no corpo e nas pontas, espera cerca de dois minutos e enxágua. No pelo curto quase não muda o resultado; no pelo de shih-tzu, lhasa e similar, a diferença aparece na escova.',
      'A fórmula desta linha é para cães e gatos, sem óleo essencial. Mesmo assim, tira todo o produto antes de secar: gato se lambe, e resíduo não deve ir para a boca.',
    ],
    usadoNaLoja: true,
    usoNaLoja: 'Usado na pelagem média e longa, entre o shampoo e a secagem.',
  },
  {
    slug: 'shampoo-hipoalergenico',
    nome: 'Shampoo hipoalergênico',
    categoria: 'banho',
    precoCentavos: 6490,
    medida: '300 ml',
    resumo: 'Sem corante e sem fragrância, para pele que coça.',
    descricao: [
      'Shampoo sem perfume e sem corante, para pet que avermelha, coça ou já reagiu a shampoo cheiroso. O frasco é de 300 ml porque o uso é pontual, não o banho de toda semana de qualquer animal.',
      'A limpeza é a mesma do shampoo neutro. O que muda é o que ficou de fora da fórmula. Não promete curar alergia alimentar nem ácaro: isso se investiga com o veterinário. Ele só evita somar mais um irritante no banho.',
      'Preço acima do shampoo comum é o padrão de prateleira. Linha hipoalergênica de 300 ml, em pet shop brasileiro, fica na casa dos sessenta reais.',
    ],
    usadoNaLoja: true,
    usoNaLoja: 'Substitui o shampoo neutro quando a ficha marca pele sensível.',
  },
  {
    slug: 'colonia-suave',
    nome: 'Colônia suave',
    categoria: 'banho',
    precoCentavos: 3990,
    medida: '120 ml',
    resumo: 'Borrifada no pelo seco, longe dos olhos e da boca.',
    descricao: [
      'Colônia de cheiro leve, do tipo algodão, feita para pet. Não é perfume de gente diluído: álcool e essência de perfumaria irritam o focinho e a pele.',
      'Borrifa no pelo já seco, no dorso, com a mão entre o jato e o rosto. Não vai em ferida, no ouvido, nos olhos nem na região genital. Não substitui banho. Animal sujo continua sujo, só que cheiroso.',
      'O frasco de 120 ml é o tamanho de balcão. Dura vários banhos se o uso for um ou dois jatos, que é o suficiente.',
    ],
    usadoNaLoja: true,
    usoNaLoja: 'Só no fim do banho, e só quando o tutor pede.',
  },
  {
    slug: 'lenco-umedecido',
    nome: 'Lenço umedecido',
    categoria: 'banho',
    precoCentavos: 2490,
    medida: '80 unidades',
    resumo: 'Limpa pata, boca e região íntima entre os banhos.',
    descricao: [
      'Lenço umedecido sem álcool, em pacote de 80. Serve para pata suja de rua, canto da boca e a região íntima entre um banho e outro.',
      'Cada folha é de uso único. Não entra no canal do ouvido e não substitui shampoo quando o pelo está oleoso. Em dia de chuva, enxuga a pata antes de o pet subir no sofá.',
      'Pacote nessa quantidade fica na faixa dos vinte e cinco reais no balcão. Pacote maior, de 100 folhas, sobe pouco; pacote de 20 sai mais caro por folha.',
    ],
    usadoNaLoja: true,
    usoNaLoja: 'Na tosa higiênica e quando o pet chega sujo de chuva.',
  },
  {
    slug: 'leave-in-desembaracador',
    nome: 'Leave-in desembaraçador',
    categoria: 'banho',
    precoCentavos: 4490,
    medida: '250 ml',
    resumo: 'Fica no pelo depois do banho e ajuda o pente a passar.',
    descricao: [
      'Creme sem enxágue para pelo longo. Passa nas pontas e ao longo do corpo, com o pelo já limpo e úmido, e penteia. Não vai na base da orelha nem no rosto.',
      'Reduz a quebra do fio na escova. Não desfaz nó fechado: nó antigo se desfaz com os dedos ou se corta. O creme só impede que o pelo limpo embole de novo com facilidade.',
      'Frasco de 250 ml rende várias sessões de pelagem longa. Em pelo curto o produto acumula e deixa o dorso grudento, então não se usa.',
    ],
    usadoNaLoja: true,
    usoNaLoja: 'Nas pontas da pelagem longa, depois do condicionador.',
  },
  {
    slug: 'bola-macica',
    nome: 'Bola maciça de borracha',
    categoria: 'brinquedo',
    precoCentavos: 1990,
    medida: '7 cm',
    resumo: 'Borracha inteiriça, sem furo, para cão que destrói bola oca.',
    descricao: [
      'Bola de borracha maciça, 7 cm, sem furo e sem apito. Quica pouco, o que evita que saia voando contra móvel dentro de casa.',
      'Serve para porte pequeno e médio. Cão grande engole essa medida ou arranca pedaço e não deve usar. A borracha aguenta mastigação melhor do que bola oca de vinil, que fura no primeiro dia.',
      'Lava com água e sabão neutro. Brinquedo de borracha nessa faixa, em pet shop, fica entre dezoito e vinte e cinco reais.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'corda-nos',
    nome: 'Corda de nós de algodão',
    categoria: 'brinquedo',
    precoCentavos: 2790,
    medida: '30 cm',
    resumo: 'Corda para puxar junto com a pessoa, não para deixar no chão o dia todo.',
    descricao: [
      'Corda de algodão trançado, cerca de 30 cm, com três nós. O brinquedo é de cabo de guerra: a pessoa segura uma ponta, o cão puxa a outra.',
      'Não deixar o cão sozinho se ele desfia e engole fio. Fio de algodão no intestino vira emergência. Quando a ponta abrir, a corda aposentou.',
      'Lava e seca à sombra. Corda úmida mofa em poucos dias, principalmente no verão. Preço de balcão de uma corda simples, sem marca importada, fica perto dos trinta reais.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'pelucia-apito',
    nome: 'Pelúcia com apito',
    categoria: 'brinquedo',
    precoCentavos: 3490,
    medida: '20 cm',
    resumo: 'Pelúcia de pelo curto com apito interno, para brincar sob olhar.',
    descricao: [
      'Bicho de pelúcia de cerca de 20 cm, pelo curto, com apito que guincha quando apertado. É brinquedo de caça e de busca, não de mastigação.',
      'Supervisionar. Pelúcia aberta solta enchimento, e enchimento engolido não sai fácil. Cão que destripa brinquedo em minutos precisa de borracha, não deste.',
      'O apito irrita gente em apartamento pequeno. Vale testar o volume na loja antes de levar. Faixa de preço de pelúcia média com apito, sem personagem licenciado.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'frisbee-flexivel',
    nome: 'Frisbee flexível',
    categoria: 'brinquedo',
    precoCentavos: 2990,
    medida: '22 cm',
    resumo: 'Disco que dobra sem quebrar, com borda arredondada.',
    descricao: [
      'Disco de borracha termoplástica, 22 cm, que dobra e volta ao formato. A borda é arredondada para não cortar a gengiva na pegada.',
      'Uso em parque, longe de vidro e de rua. Areia gasta o dente: enxágua o disco antes de guardar. Flutua em piscina rasa, então também serve de busca na água.',
      'Não é brinquedo de filhote com dente de leite. O preço, perto dos trinta reais, é o de disco nacional de pet shop, não o de linha importada de esporte canino, que passa de oitenta.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'varinha-pena',
    nome: 'Varinha com pena para gato',
    categoria: 'brinquedo',
    precoCentavos: 2290,
    medida: '40 cm',
    resumo: 'O gato caça a pena. A mão de quem brinca fica fora do jogo.',
    descricao: [
      'Vareta de cerca de 40 cm com pena sintética na ponta. O movimento imita uma presa. O gato pula na pena, não na mão, o que evita o hábito de morder gente.',
      'Sessão curta, de cinco a dez minutos. Caça sem fim frustra e o gato larga. Guardar fora do alcance: fio solto e pena solta são risco de engolir.',
      'Quando a pena desfiar, troca a ponta ou aposenta a varinha. É um dos brinquedos mais baratos da prateleira de gato e um dos que mais gasta energia.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'racao-caes-adultos',
    nome: 'Ração para cães adultos',
    categoria: 'comestivel',
    precoCentavos: 8690,
    medida: '3 kg',
    resumo: 'Ração seca de manutenção para cão adulto saudável.',
    descricao: [
      'Ração extrusada para cão adulto em manutenção. Proteína bruta na faixa de 24%, que é o patamar da linha intermediária de pet shop no Brasil, nem a econômica de milho puro nem a super premium de cinquenta reais o quilo.',
      'O pacote de 3 kg fecha cerca de um mês para um cão de 10 kg, se a porção seguir a tabela do rótulo. Não serve para filhote, nem para cadela gestante, nem para cão com doença renal: essas fórmulas são outras.',
      'Troca de ração em sete dias, misturando com a anterior. Água fresca o tempo todo. Pacote aberto fecha bem; gordura de ração rança no calor.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'racao-gatos-castrados',
    nome: 'Ração para gatos castrados',
    categoria: 'comestivel',
    precoCentavos: 6290,
    medida: '1,5 kg',
    resumo: 'Ração seca de adulto castrado, com menos gordura que a de filhote.',
    descricao: [
      'Ração para gato adulto castrado. Tem menos gordura que a fórmula de filhote e um pouco mais de fibra, para ajudar no peso. Pacote de 1,5 kg, o tamanho que cabe em apartamento sem empedrar antes de acabar.',
      'Gato come várias vezes ao dia. A porção é a do rótulo, somando o dia, não um pote cheio sem medida. Não é ração urinária de prescrição. Gato com cristal ou doença renal diagnosticada precisa da fórmula que o veterinário indicar.',
      'Nesta faixa, o quilo de ração de castrado intermediária fica na casa dos quarenta reais. Super premium da mesma categoria passa fácil de setenta o quilo.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'bifinho-frango',
    nome: 'Bifinho de frango',
    categoria: 'comestivel',
    precoCentavos: 990,
    medida: '65 g',
    resumo: 'Petisco macio para treino. Não substitui a refeição.',
    descricao: [
      'Bifinho macio de frango, pacote de 65 g. Serve partido em pedaços no treino. O limite razoável de petisco é cerca de 10% das calorias do dia. O resto continua sendo ração.',
      'Sem corante vermelho forte. Fecha o pacote depois de abrir. Em dia quente o bifinho resseca ou mofa se ficar no pote aberto.',
      'É o petisco de entrada da prateleira: um pacote pequeno fica abaixo de dez reais. Pacote econômico de 500 g desce o preço por grama e sobe o risco de o tutor tratar o petisco como comida.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'sache-gato',
    nome: 'Sachê para gato adulto',
    categoria: 'comestivel',
    precoCentavos: 450,
    medida: '85 g',
    resumo: 'Alimento úmido completo, em sachê individual.',
    descricao: [
      'Sachê de 85 g, sabor frango, alimento completo para gato adulto. Dá como refeição de um gato pequeno ou se mistura uma colher na ração seca para o gato beber mais água ao longo do dia.',
      'Aberto, o que sobrar vai à geladeira e acaba em 24 horas. No calor, sachê esquecido na tigela estraga e o gato recusa a próxima oferta.',
      'O preço unitário de sachê intermediário, sem linha veterinária, fica entre quatro e seis reais. Caixa com 15 desce um pouco o valor de cada um.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'osso-defumado',
    nome: 'Osso bovino defumado',
    categoria: 'comestivel',
    precoCentavos: 1690,
    medida: 'tamanho médio',
    resumo: 'Para gastar o dente, com a pessoa por perto.',
    descricao: [
      'Osso bovino defumado, tamanho médio. Não é osso cozido de panela: osso cozido lasca e fere a boca. O defumado é mais duro e é o tipo vendido para mastigação.',
      'Oferece por cerca de quinze minutos, com alguém olhando, e recolhe. Cão que quebra pedaço e engole, ou que vomita fácil, não deve receber. Um osso dura mais de uma sessão se guardado seco.',
      'Preço de osso médio avulso em pet shop de bairro fica entre quinze e vinte e dois reais. Osso grande, de fêmur, passa de trinta.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'coleira-nylon',
    nome: 'Coleira de nylon ajustável',
    categoria: 'acessorio',
    precoCentavos: 3690,
    medida: 'porte pequeno e médio',
    resumo: 'Nylon com engate rápido e argola para a guia.',
    descricao: [
      'Coleira de nylon com fivela de engate rápido e argola para a guia. A regulagem cobre pescoço de porte pequeno e médio. A folga certa é de dois dedos entre a coleira e o pescoço.',
      'Serve para identificação e para cão que não puxa. Cão que puxa no passeio machuca a traqueia na coleira: nesse caso o peitoral distribui a força. A plaquinha com telefone é à parte.',
      'Coleira simples de nylon, sem couro e sem luz, fica na casa dos trinta e cinco a quarenta e cinco reais.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'peitoral-h',
    nome: 'Peitoral em H',
    categoria: 'acessorio',
    precoCentavos: 7490,
    medida: 'peito 40 a 55 cm',
    resumo: 'A guia prende nas costas e o puxão não aperta o pescoço.',
    descricao: [
      'Peitoral em H, com faixa no peito e fivela no dorso. A guia prende nas costas. Quando o cão puxa, a força vai ao tronco, não à garganta.',
      'Esta medida cobre peito de 40 a 55 cm, o porte médio mais pedido. Ajusta firme sem dobrar a pele. No primeiro passeio, confere se a axila esfolou. Peitoral largo demais gira e o cão sai de ré.',
      'Peitoral nacional em H, sem refletivo importado, fica entre setenta e noventa reais. Modelo step-in de marca conhecida passa de cento e vinte.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'areia-sanitaria',
    nome: 'Areia higiênica',
    categoria: 'higiene',
    precoCentavos: 3290,
    medida: '4 kg',
    resumo: 'Bentonita que forma torrão. A camada na caixa fica em torno de 5 cm.',
    descricao: [
      'Areia de bentonita, pacote de 4 kg. Ao molhar, forma torrão, e se retira só a parte suja com a pá. A camada na caixa fica em torno de 5 cm. Menos que isso gruda no fundo.',
      'Não é areia de construção. Filhote às vezes lambe o grão na adaptação: acompanha os primeiros dias. O descarte é no lixo. Jogar no vaso entope, a menos que o rótulo diga o contrário, e este não diz.',
      'Pacote de 4 kg de bentonita comum, sem sílica e sem aroma forte, fica na casa dos trinta reais. Areia de sílica em gel custa mais e não forma torrão.',
    ],
    usadoNaLoja: false,
  },
  {
    slug: 'tapete-higienico',
    nome: 'Tapete higiênico',
    categoria: 'higiene',
    precoCentavos: 4990,
    medida: '30 unidades, 60×80 cm',
    resumo: 'Absorvente para filhote em adaptação ou cão idoso.',
    descricao: [
      'Tapete absorvente de 60 por 80 cm, pacote com 30. Serve para filhote que ainda não segura até a rua e para cão idoso ou doente que não chega ao passeio.',
      'Troca quando a superfície umedecer. Tapete saturado espalha cheiro e o cão passa a evitar o canto e faz no piso ao lado. Não é desculpa para deixar cão adulto saudável sem sair de casa.',
      'Pacote de 30 tapetes nessa medida fica entre quarenta e cinco e sessenta reais. Pacote de 7 sai mais caro por unidade e acaba em uma semana de filhote.',
    ],
    usadoNaLoja: false,
  },
]

const porSlug = new Map(produtos.map((item) => [item.slug, item]))

export function produtoPorSlug(slug: string) {
  return porSlug.get(slug) ?? null
}

export function produtosDaLoja() {
  return produtos.filter((item) => item.usadoNaLoja)
}

export function formatPreco(centavos: number) {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export const destaques = [
  'shampoo-neutro',
  'racao-caes-adultos',
  'bola-macica',
  'peitoral-h',
  'tapete-higienico',
] as const
