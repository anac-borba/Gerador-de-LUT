# Uma cena, quatro ferramentas

A abertura de *Big Buck Bunny*, filme aberto da Blender Foundation, passou pelas quatro ferramentas do Projeto Lumière. Tudo ficou em um projeto só: [`big-buck-bunny.lumiere`](https://anac-borba.github.io/Gerador-de-LUT/exemplos/big-buck-bunny.lumiere). Para abrir, baixe o arquivo e use **Projeto › Abrir arquivo .lumiere** em qualquer uma delas.

O trecho tem 28 segundos, do segundo 2 ao 30 do filme.

## 1. O que a cena é

![Analisador com os quatro planos do trecho](estudo/1-analisador.jpg)

O [Analisador](https://anac-borba.github.io/Analisador-de-Fotografia/) achou os quatro planos, com 7 segundos em média. Pelos números que ele mostra ao lado, isso é mais lento que o comum em filmes depois de 2000. O maior é o primeiro, com 9,8 segundos: a câmera desce do céu até a grama.

As cores mudam a cada plano. O céu rosa da abertura mede perto de 6.200 K e o azul atrás do pássaro, 9.100 K.

O trecho começa no segundo 2 porque, desde o zero, ele contava a tela preta do início como um plano a mais. Isso já foi corrigido: a imagem que surge do preto conta como um plano só.

## 2. Como remontar

![Previs com o quadro do filme ao lado do set](estudo/2-previs.jpg)

Na [Previs](https://anac-borba.github.io/Previs-3D/), o quadro do filme fica ao lado do set. O tronco virou uma caixa, o galho virou outra e um ator faz o papel do pássaro. Com uma lente de 50 mm em Super 35, a câmera a 60 cm do chão e 4,4 m de distância, o tamanho do personagem fica parecido com o do filme.

A lente é um palpite meu. O pássaro não tem tamanho conhecido, e nada no quadro forma um ângulo reto, então a estimativa pelas linhas não se aplica.

O outro plano refaz a descida da abertura: 24 mm, com a câmera inclinando de 24° para cima até 4° para baixo em 9 segundos.

## 3. O que mudou dentro do plano

![Continuidade comparando dois momentos do mesmo plano](estudo/3-continuidade.jpg)

A [Continuidade](https://anac-borba.github.io/Comparador-de-Continuidade/) comparou o segundo 18 com o 21,9, do mesmo plano. Ela disse que a câmera e a exposição são iguais e que algo sumiu no meio do quadro: o pássaro, que caiu do galho.

Também marcou o tronco como "mais claro", porque a luz da animação muda ali. No começo, a importância saía alta. Agora ela sai média: a textura do tronco é a mesma, e só a luz mudou.

## 4. A cor de um plano no outro

![Gerador de LUT com a cor da abertura aplicada no pássaro](estudo/4-cor.jpg)

O [Gerador de LUT](https://anac-borba.github.io/Gerador-de-LUT/) levou a cor da abertura para o plano do pássaro. O verde e o amarelo se aproximaram, e o céu azul ficou cinza, porque a abertura quase não tem azul. Na primeira vez, esse céu liso ganhou manchas: a LUT esticava alguns tons mais de dez vezes. O estudo mostrou o defeito, e agora a curva tem um limite.

## 5. Tudo junto

![Central de projetos com o plano do pássaro](estudo/5-central.jpg)

Na [central](https://anac-borba.github.io/Gerador-de-LUT/projetos.html), o plano do pássaro aparece com a câmera, os dois momentos comparados, a paleta e a LUT.

## Créditos

*Big Buck Bunny* © 2008 Blender Foundation, [peach.blender.org](https://peach.blender.org), licença [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Os quadros foram reduzidos e, na parte 4, tiveram a cor alterada.
