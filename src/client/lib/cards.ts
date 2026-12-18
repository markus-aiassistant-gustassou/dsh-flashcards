import type { Flashcard } from '../types.ts';

const RAW_CARDS: Omit<Flashcard, 'dica2'>[] = [
  { id: 'q3', numero: 'Q3', materia: 'Matemática', tema: 'Combinatória', tag: 'Análise combinatória - princípio multiplicativo', pergunta: 'Heloisa vai criar uma senha de 5 caracteres distintos, usando as 4 vogais do nome dela, {a, e, i, o}, e um algarismo de 0 a 9 no fim. Quantas senhas diferentes ela pode formar?', dica: 'São duas decisões independentes: arrumar as quatro vogais nas quatro primeiras posições e escolher o algarismo da última. Multiplique uma escolha pela outra.', resposta: 'Vogais nas 4 primeiras posições: 4 x 3 x 2 x 1 = 24 arranjos. Algarismo final: 10 opções (0 a 9). Total: 24 x 10 = 240. Gabarito A.' },
  { id: 'q27', numero: 'Q27', materia: 'História', tema: 'Atenas', tag: 'História antiga - democracia ateniense', pergunta: 'O que caracterizava o modelo democrático de Atenas na Antiguidade, e quem ficava de fora dele?', dica: 'Em Atenas quem decidia era a assembleia, com as pessoas presentes na praça. Compare isso com eleger alguém para decidir no seu lugar.', resposta: 'A participação direta dos cidadãos na assembleia (Eclésia), que decidia sem eleger representantes. Mulheres, estrangeiros e escravizados ficavam de fora. Gabarito D.' },
  { id: 'q28', numero: 'Q28', materia: 'História', tema: 'Renascimento', tag: 'Renascimento - humanismo', pergunta: 'No texto de Delumeau, a "injustiça" dos humanistas foi apresentar o Renascimento como ruptura com qual período?', dica: 'A crítica do historiador é ao jeito como os humanistas se apresentaram. Eles liam os clássicos gregos e romanos com admiração, então o período que eles desprezavam é outro.', resposta: 'Com a Idade Média, tratada como época de trevas. O Renascimento se via como retorno à Antiguidade greco-romana e rejeitava a arte medieval. Gabarito E.' },
  { id: 'q30', numero: 'Q30', materia: 'História', tema: 'Sistema de parceria', tag: 'Brasil imperial - imigração e café', pergunta: 'No contrato de Vergueiro com imigrantes alemães, eles recebiam metade do rendimento da safra e deviam ressarcir a passagem. Que sistema de trabalho é esse?', dica: 'O contrato divide a venda da safra pela metade e cobra a passagem adiantada. Qual nome de sistema de trabalho nasce dessa divisão da produção?', resposta: 'Sistema de parceria: o trabalhador recebia cotas equivalentes à metade do rendimento da venda da safra, após os custos. Colonato veio depois, com roça própria. Gabarito B.' },
  { id: 'q35', numero: 'Q35', materia: 'Geografia', tema: 'Convenção do Clima', tag: 'Questões ambientais - conferências do clima', pergunta: 'Qual tratado, adotado na Eco-92 (Rio, 1992), tem o objetivo de estabilizar a concentração de gases de efeito estufa na atmosfera?', dica: 'O nome do tratado está no próprio enunciado, ligado à Eco-92. Kyoto e Paris vieram depois, em outras conferências do clima.', resposta: 'Convenção do Clima, ou Convenção-Quadro das Nações Unidas sobre Mudança do Clima. Kyoto (1997) e Paris (2015) vieram depois. Agenda 21 é plano de ação, não tratado. Gabarito C.' },
  { id: 'q38', numero: 'Q38', materia: 'Geografia', tema: 'Sensoriamento remoto', tag: 'Cartografia - sensoriamento remoto', pergunta: 'Um projeto mede imóveis históricos com escaneamento a laser, fotogrametria, sobrevoos com drone e estação total. Que técnica de levantamento é essa?', dica: 'Os quatro métodos medem o objeto sem tocar nele. O nome da técnica vem daí. Cartografia tradicional parte de medições já feitas para desenhar o mapa.', resposta: 'Sensoriamento remoto: medir e registrar o objeto à distância, sem tocar nele. Cartografia tradicional parte de medições feitas no local. Gabarito C.' },
  { id: 'q40', numero: 'Q40', materia: 'Química', tema: 'Função oxigenada', tag: 'Química orgânica - funções oxigenadas', pergunta: 'A niacina (vitamina B3) tem, ligado ao anel piridínico, um grupo com dois oxigênios, um deles ligado a hidrogênio. Qual é a função oxigenada?', dica: 'Procure no desenho o grupo em que o oxigênio aparece ligado ao carbono do anel. Quantos oxigênios são e qual átomo acompanha o carbono: isso separa ácido carboxílico, éster, éter, álcool e amida.', resposta: 'Ácido carboxílico: o grupo carboxila tem um carbono ligado por dupla ligação a um oxigênio e por ligação simples a uma hidroxila. Amida é a nicotinamida, parecida. Gabarito B.' },
  { id: 'q43', numero: 'Q43', materia: 'Química', tema: 'Balanceamento', tag: 'Química geral - balanceamento de equações', pergunta: 'Balanceie KI + Pb(NO3)2 -> PbI2 + KNO3 com os menores coeficientes inteiros. Qual é a soma dos coeficientes e a função inorgânica do sólido amarelo (PbI2)?', dica: 'Balanceie começando pelo iodo, que aparece em dois no produto, e deixe o potássio para o fim. A soma inclui os coeficientes 1. Para a função, olhe o cátion de metal com ânion sem oxigênio.', resposta: '2 KI + 1 Pb(NO3)2 -> 1 PbI2 + 2 KNO3. Soma: 2 + 1 + 1 + 2 = 6. PbI2 é sal. Gabarito D.' },
  { id: 'q49', numero: 'Q49', materia: 'Biologia', tema: 'Vírus', tag: 'Citologia - vírus e seres acelulares', pergunta: 'Um bacteriófago tem cabeça icosaédrica e cauda contrátil, como uma "nave espacial". Que tipo de organismo é esse?', dica: 'A estrutura tem só uma cápsula de proteína guardando material genético. Compare com o que uma célula obrigatoriamente tem e pergunte do que esse organismo é feito.', resposta: 'Um vírus, portanto acelular: não tem célula, mitocôndria nem metabolismo próprio. Unicelular seria célula, e vírus não tem. Gabarito B.' },
  { id: 'q52', numero: 'Q52', materia: 'Física', tema: 'Energia potencial', tag: 'Física mecânica - energia potencial', pergunta: 'Um corpo a certa altura tem 100 J de energia potencial gravitacional. Se a altura dobra e o resto não muda, qual é a nova energia?', dica: 'Pense na energia como algo que cresce junto com a altura. Nada além da altura mudou, então a mudança no valor acompanha a mudança na altura.', resposta: 'A energia potencial é proporcional à altura (E = m g h). Dobrando h, a energia dobra: 200 J. Gabarito D.' },
  { id: 'q55', numero: 'Q55', materia: 'Física', tema: 'Espelho plano', tag: 'Óptica geométrica - espelho plano', pergunta: 'Um palito está a 8 cm de um espelho plano. No experimento 1 ele se afasta 2 cm; no 2, partindo da posição original, se aproxima 1 cm. Qual é a distância, em módulo, entre as duas imagens?', dica: 'Desenhe o espelho como uma linha e a imagem sempre do outro lado, à mesma distância do objeto. Resolva o experimento 1 e o 2 separados e só no fim compare as duas posições.', resposta: 'A imagem fica à mesma distância atrás do espelho. Exp 1: objeto a 10 cm, imagem a 10 cm. Exp 2: objeto a 7 cm, imagem a 7 cm. Diferença: 10 - 7 = 3 cm. Gabarito C.' },
];

export const CARDS: Flashcard[] = RAW_CARDS.map((card) => ({ ...card, dica2: '' }));

const DICAS2: Record<string, string> = {
  q3: 'As vogais não se repetem e a ordem importa: 4 x 3 x 2 x 1. O algarismo final tem 10 opções.',
  q27: 'Cidadão ateniense era só o homem adulto, livre e filho de pais atenienses: uma parte pequena da população.',
  q28: 'Os humanistas traduziam e imitavam gregos e romanos, e se viam como continuidade deles. Pergunte o que eles liam com admiração e, por oposição, o que desprezavam.',
  q30: 'O contrato não paga salário fixo: divide o resultado da safra entre quem trabalha e quem financia. Procure o nome do sistema que descreve essa divisão.',
  q35: 'Kyoto e Paris carregam o nome da cidade onde nasceram. O tratado de 1992 tem um nome genérico, ligado ao próprio clima.',
  q38: 'Os quatro métodos medem sem tocar no objeto. Descarte o que depende de ir ao campo medir com régua ou trena.',
  q40: 'Conte os oxigênios do grupo e veja o que está ligado ao carbono: O com H é hidroxila, O entre dois carbonos é éter, O com N é amida.',
  q43: 'Comece pelo iodo: ele entra 1 no KI e sai 2 no PbI2. Ponha 2 no KI e siga pelo potássio, deixando o chumbo para o fim.',
  q49: 'Célula tem membrana, citoplasma e material genético. Olhe a figura e pergunte do que ela é feita, e não quantas células tem.',
  q52: 'A conta é m vezes g vezes h. Se só h dobra e o resto fica igual, o produto acompanha a mudança de h.',
  q55: 'Desenhe o espelho como uma linha. A imagem fica atrás, na mesma distância do objeto. Marque 8 cm atrás, depois 10 e depois 7.',
};

const ALTERNATIVAS: Record<string, { alternativas: string[]; correta: number }> = {
  q3: {
    alternativas: ['240', '216', '180', '150', '120'],
    correta: 0,
  },
  q27: {
    alternativas: [
      'Garantia a escolha de representantes pelo povo',
      'Opunha-se à exploração do trabalho escravo',
      'Restringia-se à camada militar da população',
      'Baseava-se na participação direta dos cidadãos',
      'Permitia o acesso de mulheres e estrangeiros',
    ],
    correta: 3,
  },
  q28: {
    alternativas: [
      'Produção de elementos culturais nacionalistas nos países europeus',
      'Elaboração de um sentimento de ruptura com a Antiguidade',
      'Geração de um progresso material ilimitado na Europa',
      'Incompreensão da estética criada no mundo greco-romano',
      'Rejeição das expressões artísticas elaboradas na Idade Média',
    ],
    correta: 4,
  },
  q30: {
    alternativas: [
      'Sucesso na substituição da mão de obra escrava',
      'Sistema de parceria na lavoura cafeeira',
      'Repressão aos refugiados vindos da Europa',
      'Regime do colonato nas regiões litorâneas',
      'Intervenção do Estado nas relações de trabalho',
    ],
    correta: 1,
  },
  q35: {
    alternativas: [
      'Protocolo de Kyoto',
      'Agenda 21',
      'Convenção do Clima',
      'Acordo de Paris',
      'Acordo de Escazú',
    ],
    correta: 2,
  },
  q38: {
    alternativas: [
      'Cartografia tradicional',
      'Anamorfoses',
      'Sensoriamento remoto',
      'Mapas de isotermas',
      'Projeções cônicas',
    ],
    correta: 2,
  },
  q40: {
    alternativas: ['Éster', 'Ácido carboxílico', 'Éter', 'Álcool', 'Amida'],
    correta: 1,
  },
  q43: {
    alternativas: ['4 e sal', '6 e óxido', '4 e base', '6 e sal', '4 e óxido'],
    correta: 3,
  },
  q49: {
    alternativas: [
      'Possui mitocôndrias',
      'É acelular',
      'É isento de proteínas',
      'Possui metabolismo próprio',
      'É unicelular',
    ],
    correta: 1,
  },
  q52: {
    alternativas: ['25 J', '50 J', '100 J', '200 J', '400 J'],
    correta: 3,
  },
  q55: {
    alternativas: ['1 cm', '2 cm', '3 cm', '4 cm', '6 cm'],
    correta: 2,
  },
};

for (const card of CARDS) {
  card.dica2 = DICAS2[card.id] || '';
  const alternativas = ALTERNATIVAS[card.id];
  if (alternativas) {
    card.alternativas = alternativas.alternativas.slice();
    card.correta = alternativas.correta;
  }
}

// Identificacoes que nenhum cartao proprio pode reutilizar.
export const BASE_IDS = new Set(CARDS.map((card) => card.id));
