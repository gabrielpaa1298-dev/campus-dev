export interface Question {
  id: string;
  month: number;
  skill: string;
  q: string;
  options: string[];
  answer: number;
  why: string;
}

const Q = (id: string, month: number, skill: string, q: string, options: string[], answer: number, why: string): Question => ({ id, month, skill, q, options, answer, why });

export const QUESTIONS: Question[] = [
  Q('m1a', 1, 'logica', 'Quanto vale 1010 em binário, no sistema decimal?', ['8', '10', '12', '5'], 1, '8 + 0 + 2 + 0 = 10.'),
  Q('m1b', 1, 'algoritmos', 'Qual a complexidade da busca binária?', ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'], 2, 'A cada passo ela descarta metade do array.'),
  Q('m1c', 1, 'algoritmos', 'O que a busca binária exige do array?', ['Ser pequeno', 'Estar ordenado', 'Ter só números positivos', 'Não ter repetidos'], 1, 'Sem ordenação não dá para saber qual metade descartar.'),
  Q('m1d', 1, 'estruturas', 'Uma pilha (stack) segue qual regra?', ['FIFO', 'LIFO', 'Aleatória', 'Por prioridade'], 1, 'Last In, First Out: o último a entrar é o primeiro a sair.'),
  Q('m1e', 1, 'git', 'Qual comando grava as mudanças preparadas no histórico?', ['git add', 'git push', 'git commit', 'git status'], 2, 'add prepara, commit grava, push envia ao GitHub.'),
  Q('m1f', 1, 'github', 'Para que serve um pull request?', ['Apagar uma branch', 'Propor e revisar mudanças antes do merge', 'Baixar o repositório', 'Criar um commit'], 1, 'PR é onde a mudança é discutida, revisada e então mesclada.'),
  Q('m1g', 1, 'estruturas', 'Qual estrutura busca por chave em tempo médio O(1)?', ['Array não ordenado', 'Lista ligada', 'Tabela hash', 'Pilha'], 2, 'Hash calcula a posição direto a partir da chave.'),

  Q('m2a', 2, 'js', 'Qual o resultado de [1, 2, 3].map(n => n * 2)?', ['[1, 2, 3]', '[2, 4, 6]', '12', 'undefined'], 1, 'map transforma cada item e devolve um array novo.'),
  Q('m2b', 2, 'js', 'O que é uma closure?', ['Um laço infinito', 'Uma função que lembra as variáveis do escopo onde foi criada', 'Um tipo de array', 'Um erro de sintaxe'], 1, 'Por isso um contador consegue guardar estado privado.'),
  Q('m2c', 2, 'js', 'Qual a diferença entre == e ===?', ['Nenhuma', '=== também compara o tipo', '== é mais rápido', '=== só funciona com números'], 1, '=== não faz conversão de tipo; prefira sempre ele.'),
  Q('m2d', 2, 'async', 'O que await faz?', ['Bloqueia o navegador inteiro', 'Pausa a função async até a Promise resolver', 'Cria uma thread', 'Repete a Promise'], 1, 'Só a função async espera; o resto da aplicação continua.'),
  Q('m2e', 2, 'async', 'Promise.all rejeita quando…', ['Todas falham', 'Qualquer uma falha', 'Nunca rejeita', 'Demora mais de 1s'], 1, 'Para tolerar falhas use Promise.allSettled.'),
  Q('m2f', 2, 'ts', 'Em TypeScript, o que faz um generic como function f<T>(x: T): T?', ['Desliga a tipagem', 'Preserva o tipo de entrada na saída', 'Converte tudo para string', 'Só aceita números'], 1, 'Generics deixam a função reutilizável sem perder o tipo.'),

  Q('m3a', 3, 'react', 'Por que listas no React precisam de key?', ['Para estilizar', 'Para o React identificar cada item entre renderizações', 'Para ordenar', 'É opcional e não faz nada'], 1, 'Sem key estável, o React pode reaproveitar o item errado.'),
  Q('m3b', 3, 'react', 'Como atualizar um estado que é array sem mutar?', ['arr.push(x)', 'setArr([...arr, x])', 'arr[0] = x', 'arr.length++'], 1, 'Crie um array novo; mutar não dispara nova renderização.'),
  Q('m3c', 3, 'hooks', 'useEffect sem array de dependências roda…', ['Uma vez', 'Nunca', 'Após toda renderização', 'Só ao desmontar'], 2, 'Com [] roda uma vez; com [x] quando x muda.'),
  Q('m3d', 3, 'hooks', 'Quando usar useReducer em vez de useState?', ['Nunca', 'Quando o estado tem várias ações e regras de transição', 'Só com números', 'Para CSS'], 1, 'Concentra as regras num lugar só e facilita testar.'),
  Q('m3e', 3, 'rest', 'Qual método HTTP é usado para criar um recurso?', ['GET', 'POST', 'DELETE', 'HEAD'], 1, 'POST cria; PUT/PATCH atualizam; DELETE remove.'),
  Q('m3f', 3, 'testes', 'O que é um teste unitário?', ['Teste manual no navegador', 'Teste de uma pequena parte isolada do código', 'Teste de carga', 'Teste com usuários reais'], 1, 'Testa uma função ou componente isolado, de forma rápida.'),

  Q('m4a', 4, 'node', 'O que é um middleware no Express?', ['Um banco de dados', 'Uma função que roda entre a requisição e a resposta', 'Um componente React', 'Um tipo de teste'], 1, 'Ex.: autenticação, logs, parse de JSON.'),
  Q('m4b', 4, 'rest', 'Qual status para "recurso não encontrado"?', ['200', '201', '404', '500'], 2, '4xx = erro do cliente; 404 = não existe.'),
  Q('m4c', 4, 'sql', 'Qual cláusula junta linhas de duas tabelas?', ['GROUP BY', 'JOIN', 'ORDER BY', 'LIMIT'], 1, 'JOIN combina tabelas por uma coluna em comum.'),
  Q('m4d', 4, 'sql', 'Para contar clientes por cidade você usa…', ['WHERE', 'GROUP BY com COUNT(*)', 'DISTINCT sozinho', 'UPDATE'], 1, 'GROUP BY agrupa; COUNT conta cada grupo.'),
  Q('m4e', 4, 'auth', 'Como senhas devem ser guardadas?', ['Em texto puro', 'Criptografadas com chave reversível', 'Com hash lento e salt (bcrypt/argon2)', 'Em base64'], 2, 'Hash lento com salt dificulta ataques mesmo se o banco vazar.'),
  Q('m4f', 4, 'seguranca', 'Como evitar SQL injection?', ['Concatenar strings com cuidado', 'Usar queries parametrizadas', 'Esconder o banco', 'Usar HTTPS'], 1, 'Parâmetros separam dados de comandos.'),

  Q('m5a', 5, 'docker', 'O que um Dockerfile descreve?', ['O banco de dados', 'Como montar a imagem da aplicação', 'O CSS do site', 'Os testes'], 1, 'Base, dependências, cópia do código e comando de start.'),
  Q('m5b', 5, 'docker', 'Para subir app + Postgres juntos localmente…', ['docker compose', 'git merge', 'npm audit', 'ssh'], 0, 'O compose orquestra vários containers.'),
  Q('m5c', 5, 'cicd', 'O que o CI deve fazer a cada push?', ['Apagar a branch', 'Instalar, testar e buildar automaticamente', 'Enviar e-mail ao cliente', 'Nada'], 1, 'Assim nenhum código quebrado chega à main.'),
  Q('m5d', 5, 'seguranca', 'Onde ficam chaves de API num projeto?', ['No código, comentadas', 'Em variáveis de ambiente fora do repositório', 'No README', 'No front-end'], 1, '.env no .gitignore e segredos no provedor de deploy.'),
  Q('m5e', 5, 'portfolio', 'O que um bom README de portfólio precisa ter?', ['Só o nome', 'Problema, stack, prints, link e como rodar', 'A senha do banco', 'O histórico de commits'], 1, 'É a vitrine que o recrutador lê primeiro.'),
  Q('m5f', 5, 'ia_api', 'Onde chamar uma API de IA paga num app web?', ['Direto do navegador com a chave', 'Pelo back-end, guardando a chave no servidor', 'Num arquivo público', 'No HTML'], 1, 'Chave no front-end fica exposta para qualquer um.'),

  Q('m6a', 6, 'carreira', 'Como descrever um projeto no currículo?', ['"Fiz um site"', 'Problema, stack e resultado com número', 'Só a lista de tecnologias', 'O link do Instagram'], 1, 'Ex.: "Sistema de funil para Telegram — Next.js + Supabase — X usuários".'),
  Q('m6b', 6, 'leetcode', 'Two Sum em O(n) usa principalmente…', ['Dois laços aninhados', 'Um Map de valor → índice', 'Ordenação', 'Recursão'], 1, 'Para cada número, procure o complemento no Map.'),
  Q('m6c', 6, 'carreira', 'O método STAR serve para…', ['Escrever SQL', 'Responder perguntas comportamentais', 'Fazer deploy', 'Nomear branches'], 1, 'Situação, Tarefa, Ação, Resultado.'),
  Q('m6d', 6, 'ingles', '"Feature branch" significa…', ['Branch de uma funcionalidade', 'Branch principal', 'Branch apagada', 'Um bug'], 0, 'Uma branch criada para desenvolver uma funcionalidade.'),
  Q('m6e', 6, 'carreira', 'Quantas vagas aplicar por semana segundo o plano?', ['1', '5 a 10', '50', 'Nenhuma até estar pronto'], 1, 'Volume constante com currículo bem feito.'),
  Q('m6f', 6, 'leetcode', 'Qual a complexidade de um laço dentro de outro sobre o mesmo array?', ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], 2, 'Para cada item, percorre todos de novo.'),
];
