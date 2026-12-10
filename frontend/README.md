# Doce Castanha Brownie Shop

# DOCE CASTANHA — Loja Virtual de Brownies Artesanais

Desenvolva a primeira versão de uma loja virtual para a marca Doce Castanha, especializada em brownies artesanais.

**IMPORTANTE: Este projeto deve ser desenvolvido como uma aplicação frontend completa, com páginas navegáveis e funcionalidades demonstrativas. Não implementar backend ou serviços externos nesta etapa.**

## 1. IDENTIDADE VISUAL

Utilize as imagens anexadas como referências oficiais da marca:

- Logo Doce Castanha.
- Mascote: cachorro andando de skate.
- Embalagens dos brownies.

A identidade visual deve combinar cultura skate, streetwear, design vintage e produção artesanal.

Referência estética: Vans e marcas independentes de skate, utilizando elementos como checkerboard, tipografia pesada e composições gráficas descontraídas. Não copiar materiais proprietários dessas marcas.

Paleta:
- Verde escuro: #064B32.
- Creme: #F5F3E8.
- Marrom brownie: #75452F.
- Branco: #FFFFFF.

A identidade precisa aparecer em todas as páginas, inclusive no painel administrativo, mantendo a área administrativa um pouco mais funcional e organizada.

Não utilizar imagens geradas por IA. Utilize imagens temporárias de brownies artesanais de boa qualidade, preparadas para substituição posterior pelos assets oficiais.

## 2. ESTRUTURA E PÁGINAS

### HOME (/)

Criar uma página inicial contendo:

1. Header:
   - Logo.
   - Navegação.
   - Link para início, produtos e contato.
   - Ícone de carrinho com contador de itens.

2. Banner principal:
   - Composição visual impactante.
   - Mascote e identidade gráfica.
   - Fotografia de brownies.
   - Chamada principal e botão para conhecer os produtos.

3. Categorias e pesquisa:
   - Campo de busca.
   - Categorias para filtrar os produtos.
   - Filtros funcionais.

4. Produtos:
   - Grid responsivo.
   - Fotografias.
   - Nome e preço.
   - Acesso à página individual do produto.

5. Contato:
   - Chamada para conhecer a marca.
   - Links demonstrativos para redes sociais e contato.

6. Footer:
   - Logo.
   - Navegação.
   - Informações da marca.

O Lovable pode sugerir e adicionar pequenas seções que realmente valorizem a experiência, desde que mantenha a identidade visual e evite aumentar desnecessariamente o escopo.

### PRODUTO (/produto/:id)

Criar uma página individual contendo:

- Fotografia principal e imagens adicionais.
- Nome do produto.
- Descrição.
- Preço.
- Controle de quantidade com botões de adicionar e remover.
- Botão de adicionar ao carrinho.

Após adicionar o produto, abrir um dialog de confirmação com duas ações:
- Continuar comprando.
- Ir para o carrinho.

### CARRINHO (/carrinho)

Criar uma página contendo:

- Lista de produtos adicionados.
- Imagem, nome, preço e quantidade.
- Controles para aumentar ou diminuir quantidade.
- Opção de remover produtos.
- Subtotal e total.
- Botão para continuar comprando.
- Botão para prosseguir com o pedido (demonstrativo nesta versão).

O carrinho deve persistir mesmo após atualizar a página, utilizando armazenamento local do navegador.

Criar também um estado visual apropriado para carrinho vazio.

### LOGIN (/login)

Criar uma tela de acesso administrativo com:

- Campo de e-mail.
- Campo de senha.
- Botão de entrar.
- Identidade visual da Doce Castanha.

Nesta etapa, implementar apenas uma autenticação demonstrativa, sem segurança real ou integração externa.

### PAINEL ADMINISTRATIVO (/admin)

Criar uma área administrativa funcional e organizada.

Incluir:

**Dashboard:**
- Quantidade de produtos cadastrados.
- Produtos disponíveis.
- Produtos indisponíveis.
- Resumo visual simples.

**Gerenciamento de produtos:**
- Listar produtos.
- Cadastrar produtos.
- Editar produtos.
- Excluir produtos.
- Pesquisar produtos.

Cada produto deve possuir:
- Nome.
- Descrição.
- Preço.
- Categoria.
- Imagem.
- Disponibilidade (disponível/esgotado).

O cadastro e a edição devem utilizar formulários com validação.

A exclusão deve exigir confirmação.

As alterações realizadas no painel devem refletir no catálogo da loja.

Utilizar dados locais demonstrativos e persistência no navegador para simular o funcionamento do CRUD.

## 3. REQUISITOS TÉCNICOS

- React.
- TypeScript.
- Tailwind CSS.
- Componentes reutilizáveis.
- Código organizado.
- Separação entre páginas, componentes, dados e funcionalidades.
- Layout responsivo para desktop e dispositivos móveis.

Preparar a estrutura para futura integração com uma API REST externa.

Não implementar:
- Backend.
- Banco de dados.
- Supabase.
- Autenticação real.
- Resend.
- Integração com GitHub.
- Gateway de pagamento.
- Checkout real.

Não adicionar dependências ou serviços externos desnecessários.

## 4. DIREÇÃO DE DESIGN

O resultado precisa ter personalidade e parecer uma marca profissional.

Priorizar:
- Tipografia forte e expressiva.
- Checkerboard aplicado criativamente.
- Mascote integrado à identidade.
- Fotografias apetitosas.
- Contrastes entre verde, creme e marrom.
- Botões e componentes personalizados.
- Composições assimétricas e editoriais.
- Animações discretas.
- Responsividade real.

Evitar layouts genéricos de confeitaria, excesso de cards arredondados, gradientes aleatórios e elementos visuais sem relação com a marca.

## 5. RESULTADO ESPERADO

Entregar uma primeira versão navegável e visualmente consistente, com todas as páginas solicitadas e suas funcionalidades demonstrativas.

O código deve estar preparado para evolução e integração com backend próprio futuramente.

Priorizar a fidelidade à identidade da Doce Castanha, a experiência de compra e a organização do código.

Não expandir o escopo com funcionalidades não solicitadas.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2aa4283c-3058-4560-a998-7b64aa288b90).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
