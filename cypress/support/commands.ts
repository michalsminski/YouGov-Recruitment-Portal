/// <reference types="cypress" />

// ***********************************************
// This example commands.ts shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to select DOM element by data-cy attribute.
       * @example cy.dataCy('greeting')
       */
      dataCy(value: string): Chainable<JQuery<HTMLElement>>;
      
      /**
       * Custom command to login to the application
       * @example cy.login('user@example.com', 'password')
       */
      login(email: string, password: string): Chainable<void>;
      
      /**
       * Custom command to navigate to a specific page
       * @example cy.navigateTo('dashboard')
       */
      navigateTo(page: string): Chainable<void>;
      
      /**
       * Custom command to wait for 3D visualization to load
       * @example cy.waitForVisualization()
       */
      waitForVisualization(): Chainable<void>;
    }
  }
}

Cypress.Commands.add('dataCy', (value: string) => {
  return cy.get(`[data-cy=${value}]`);
});

Cypress.Commands.add('login', (email: string, password: string) => {
  // Mock login for testing purposes
  cy.session([email, password], () => {
    cy.visit('/');
    // Simulate login process
    cy.window().then((win) => {
      win.localStorage.setItem('user', JSON.stringify({ email, authenticated: true }));
    });
  });
});

Cypress.Commands.add('navigateTo', (page: string) => {
  const routes: { [key: string]: string } = {
    dashboard: '/dashboard',
    visualization: '/data-visualization',
    recruitment: '/recruitment',
    candidates: '/candidates'
  };
  
  const route = routes[page] || '/dashboard';
  cy.visit(route);
  cy.url().should('include', route);
});

Cypress.Commands.add('waitForVisualization', () => {
  // Wait for Three.js scene to be initialized
  cy.get('canvas', { timeout: 10000 }).should('be.visible');
  cy.get('.loading', { timeout: 10000 }).should('not.exist');
});

export {};
