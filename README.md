# Syx Cidades, site

Mapa interativo para ver plantas de cidade de Songs of Syx antes de construir no jogo. O site só mostra e confere. As mudanças na cidade são feitas fora daqui.

- Escolha uma cidade publicada ou cole o texto de cidade inteira do mod Better Blueprints.
- Meça pelas réguas, que contam os quadrados a partir do trono.
- Veja o desenho simples, igual ao da folha de estoque, ou troque por telhados e interior, com luz das tochas e a caminhada das casas até cada serviço.
- Copie o texto para colar no jogo, direto do painel.
- Veja quantas caixas marcar de cada produto em cada armazém, quando a cidade traz essa conta.
- Aprove ou peça mudança. O site monta a mensagem, e você cola na conversa.

`cidade.js` lê e confere o texto, `app.js` desenha, `dados.json` guarda nome, grupo e alcance dos prédios, e `cidades` guarda os textos publicados. Não há etapa de montagem. Para testar, rode `python3 -m http.server` nesta pasta.

Alcances e tamanhos vêm de Songs of Syx, da Gamatron, versão 0.71.96. Este projeto não é oficial. A letra é a [Inter](https://github.com/rsms/inter), com a licença em `LICENCA-Inter.txt`.

Ao mudar o site, aumente o número depois de `?v=` no `index.html` e na primeira linha do `app.js`. Sem isso o navegador pode mostrar a versão guardada.
