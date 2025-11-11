const BASE_URL = 'https://www.saucedemo.com/';

function login(username, password) {
  cy.get('[data-test="username"]').clear().type(username);
  cy.get('[data-test="password"]').clear().type(password);
  cy.get('[data-test="login-button"]').click();
}

function assertSorted(names, order = 'asc') {
  const sorted = [...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  if (order === 'desc') sorted.reverse();
  expect(names, `lista deve estar em ordem ${order}`).to.deep.equal(sorted);
}

describe('Funcionalidade: Login', () => {
  beforeEach(() => {
    cy.clearAllCookies();
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.visit(BASE_URL);
  });

  it('Login com credenciais válidas > Redirecionar para página de produtos', () => {
    login('standard_user', 'secret_sauce');
    cy.url().should('include', 'inventory');
    cy.get('.inventory_list').should('be.visible');
  });

  it('Login com senha inválida > Exibir mensagem de erro', () => {
    login('standard_user', 'senha_errada');
    cy.get('.error-message-container')
      .should('be.visible')
      .and('contain.text', 'Username and password do not match')
      .and('contain.text', 'Epic sadface');
  });

  it('Login com usuário bloqueado > Exibir mensagem “user has been locked out”', () => {
    login('locked_out_user', 'secret_sauce');
    cy.get('.error-message-container')
      .should('be.visible')
      .and('contain.text', 'locked out');
  });

  it('Login com campos vazios > Impedir login e exibir alerta', () => {
    cy.get('[data-test="login-button"]').click();
    cy.get('.error-message-container')
      .should('be.visible')
      .and('contain.text', 'Username is required');
  });
});

describe('Funcionalidade: Produtos', () => {
  beforeEach(() => {
    cy.clearAllCookies();
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.visit(BASE_URL);
    login('standard_user', 'secret_sauce');
    cy.url().should('include', 'inventory');
  });

  it('Validar exibição da lista de produtos > Todos os produtos aparecem após login', () => {
    cy.get('.inventory_item').should('have.length.at.least', 1).and('have.length', 6);
  });

  it('Ordenação A → Z > Produtos em ordem alfabética crescente', () => {
    cy.get('[data-test="product-sort-container"]').select('az');
    cy.get('.inventory_item_name').then($els => {
      const names = [...$els].map(el => el.textContent.trim());
      assertSorted(names, 'asc');
    });
  });

  it('Ordenação Z → A > Produtos em ordem alfabética decrescente', () => {
    cy.get('[data-test="product-sort-container"]').select('za');
    cy.get('.inventory_item_name').then($els => {
      const names = [...$els].map(el => el.textContent.trim());
      assertSorted(names, 'desc');
    });
  });
});

describe('Funcionalidade: Carrinho', () => {
  beforeEach(() => {
    cy.clearAllCookies();
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.visit(BASE_URL);
    login('standard_user', 'secret_sauce');
    cy.url().should('include', 'inventory');
  });

  it('Adicionar 1 produto ao carrinho > Contador do carrinho = 1', () => {
    cy.get('.inventory_item').eq(0).contains('Add to cart').click();
    cy.get('.shopping_cart_badge').should('contain.text', '1');
  });

  it('Adicionar 2 produtos ao carrinho > Contador do carrinho = 2', () => {
    cy.get('.inventory_item').eq(0).contains('Add to cart').click();
    cy.get('.inventory_item').eq(1).contains('Add to cart').click();
    cy.get('.shopping_cart_badge').should('contain.text', '2');
  });

  it('Remover produto do carrinho > Carrinho atualiza corretamente', () => {
    cy.get('.inventory_item').eq(0).contains('Add to cart').click();
    cy.get('.inventory_item').eq(1).contains('Add to cart').click();
    cy.get('.shopping_cart_link').click();
    cy.url().should('include', 'cart');
    cy.get('.cart_item').should('have.length', 2);
    cy.get('.cart_item').eq(0).contains('Remove').click();
    cy.get('.cart_item').should('have.length', 1);
  });

  it('Visualizar carrinho > Itens adicionados são exibidos', () => {
    cy.get('.inventory_item').eq(0).contains('Add to cart').click();
    cy.get('.inventory_item').eq(1).contains('Add to cart').click();
    cy.get('.shopping_cart_link').click();
    cy.get('.cart_item').should('have.length', 2);
    cy.get('.cart_item .inventory_item_name').should('have.length', 2);
  });
});

describe('Funcionalidade: Checkout', () => {
  beforeEach(() => {
    cy.clearAllCookies();
    cy.clearAllLocalStorage();
    cy.clearAllSessionStorage();
    cy.visit(BASE_URL);
    login('standard_user', 'secret_sauce');
    cy.url().should('include', 'inventory');
    cy.get('.inventory_item').eq(0).contains('Add to cart').click();
    cy.get('.shopping_cart_link').click();
    cy.url().should('include', 'cart');
  });

  it('Preencher dados válidos > Avança para página de revisão', () => {
    cy.get('[data-test="checkout"]').click();
    cy.url().should('include', 'checkout-step-one');
    cy.get('[data-test="firstName"]').type('Joao');
    cy.get('[data-test="lastName"]').type('Silva');
    cy.get('[data-test="postalCode"]').type('12345000');
    cy.get('[data-test="continue"]').click();
    cy.url().should('include', 'checkout-step-two');
    cy.get('.title').should('contain.text', 'Checkout: Overview');
  });

  it('Campos vazios no checkout > Exibir aviso de preenchimento obrigatório', () => {
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="continue"]').click();
    cy.get('.error-message-container')
      .should('be.visible')
      .and('contain.text', 'First Name is required');
  });

  it('Finalizar compra > Exibir mensagem “Thank you for your order!”', () => {
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="firstName"]').type('Maria');
    cy.get('[data-test="lastName"]').type('Oliveira');
    cy.get('[data-test="postalCode"]').type('04567000');
    cy.get('[data-test="continue"]').click();
    cy.get('[data-test="finish"]').click();
    cy.get('.complete-header').should('contain.text', 'Thank you for your order!');
  });

  it('Cancelar checkout > Retorna para lista de produtos', () => {
    cy.get('[data-test="checkout"]').click();
    cy.get('[data-test="firstName"]').type('Ana');
    cy.get('[data-test="lastName"]').type('Souza');
    cy.get('[data-test="postalCode"]').type('13000000');
    cy.get('[data-test="continue"]').click();
    cy.url().should('include', 'checkout-step-two');
    cy.get('[data-test="cancel"]').click();
    cy.url().should('include', 'inventory');
    cy.get('.inventory_list').should('be.visible');
  });
});

