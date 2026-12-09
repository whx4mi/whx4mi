# Dados dos gráficos

Os SVGs são gerados pelo próprio repositório, no tema vermelho do perfil. O card de resumo usa as mesmas contagens dos gráficos, sem imagens de estatísticas hospedadas por terceiros.

- **Contribuições:** datas, intensidades e quantidades exibidas no calendário público do perfil do GitHub. O total pode incluir contribuições privadas agregadas se o titular habilitou essa exibição; o gráfico não identifica repositórios privados.
- **Linguagens:** contagem de repositórios públicos por linguagem principal informada pela API do GitHub. Inclui os repositórios sem linguagem classificada e projetos derivados de outras bases. Não representa autoria integral, quantidade de código escrita por mim ou nível de domínio.
- **Projetos:** categorias dos nove projetos apresentados no portfólio, definidas em [projects.json](projects.json). Um projeto recebe uma categoria principal para este gráfico.

A data de coleta é mostrada nas imagens e em [profile-stats.json](profile-stats.json). Para atualizar, use Node.js 22 ou superior, na raiz deste repositório:

```sh
node scripts/update-profile.mjs
```

Depois, revise os SVGs e publique a atualização em um commit. O script consulta dados públicos e não exige token. Se os dados não puderem ser lidos ou validados, ele encerra sem substituir os gráficos.

## Animações do terminal

As cenas de apresentação, `whoami` e experiência ficam em [terminal-scenes.json](terminal-scenes.json). São animações visuais; os comandos não executam no GitHub. O portfólio mantém o terminal interativo.

Para gerar os GIFs e as alternativas estáticas, instale `sharp` e execute, na raiz do repositório:

```sh
npm install --no-save sharp
node scripts/render-terminal.cjs
```

Os comandos são digitados antes da saída, que aparece progressivamente. A cena completa permanece por 16 segundos antes de repetir. O README oferece transcrições expansíveis e imagens PNG para a preferência de movimento reduzido.
