# 🛒 Minha Lista de Compras (PWA)

Um aplicativo web moderno, rápido e offline-first para gerenciamento de listas de mercado. Projetado para ser simples, bonito e funcional.

![App Icon](./icon.png)

## 🌟 Funcionalidades Principais

### 🧠 Inteligência & Agilidade
- **Sugestões Inteligentes**: O app aprende com você. Ao digitar "Leite", ele sugere automaticamente a marca, categoria e preço baseados na sua última compra.
- **Autopreenchimento**: Categorias são selecionadas automaticamente para itens conhecidos.
- **Histórico**: Base de dados local que cresce conforme você usa.

### 🎨 Interface (UI/UX)
- **Modo Escuro (Dark Mode)**: Suporte completo a tema escuro (com ícones ajustados 🌙︎) e claro, além de modo automático via sistema.
- **Design Responsivo**: Funciona perfeitamente em celulares e desktops.
- **Interações Suaves**: Botões animados, feedback visual e layout intuitivo.
- **Barra de Totais Fixa**: Acompanhe o valor total da compra em tempo real no rodapé.

### 📶 Offline & PWA
- **100% Offline**: Funciona sem internet (Service Worker). Ideal para supermercados sem sinal.
- **Instalável**: Pode ser adicionado à tela inicial do Android/iOS como um aplicativo nativo (`manifest.json`).

## 🛠️ Tecnologia

Construído com tecnologias web puras para máxima performance e zero dependências de build complexas:

- **HTML5**: Estrutura semântica e acessível.
- **CSS3**: Variáveis CSS (Custom Properties) para temas dinâmicos e layout Flexbox/Grid.
- **JavaScript (Vanilla)**: Lógica reativa sem frameworks pesados. `LocalStorage` para persistência de dados.

## 📂 Estrutura do Projeto

- `index.html`: Estrutura principal e modais.
- `style.css`: Estilização completa, temas e variáveis de design.
- `app.js`: Toda a lógica de negócios (CRUD, sugestões, temas, dados).
- `data.js`: (Opcional/Incorporado) Dados iniciais e mocks.
- `manifest.json`: Configuração para instalação PWA.
- `service-worker.js`: Gerenciamento de cache offline.

## 🚀 Como Usar

1. **Abrir**: Basta abrir o arquivo `index.html` em qualquer navegador moderno.
2. **Instalar (Opcional)**: No celular, toque em "Adicionar à Tela Inicial" para instalar o app.
3. **Usar**:
    - Clique no **+** para adicionar itens.
    - Toque no item para **Editar**.
    - Marque o checkbox para mover para o **Carrinho**.
    - No carrinho, o botão **+** vira **Restaurar ↺** para devolver itens à lista.

## 🤝 Contribuição

Sinta-se livre para sugerir melhorias ou reportar bugs!

---
*Versão 1.5 - Atualizado em 2026*
