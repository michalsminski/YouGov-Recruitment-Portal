describe('Dashboard Component', () => {
  beforeEach(() => {
    cy.navigateTo('dashboard');
  });

  it('should display the dashboard with metrics', () => {
    cy.get('h1').should('contain', 'Executive Dashboard');
    cy.get('.metrics-grid').should('be.visible');
    cy.get('.metric-card').should('have.length.at.least', 4);
  });

  it('should show real-time data updates', () => {
    cy.get('.chart-container').should('be.visible');
    cy.get('button').contains('Pause Real-time').should('be.visible');
    
    // Test real-time toggle
    cy.get('button').contains('Pause Real-time').click();
    cy.get('button').contains('Resume Real-time').should('be.visible');
  });

  it('should filter data by region', () => {
    cy.get('select').first().select('North America');
    cy.get('.activity-list').should('be.visible');
  });

  it('should display recent activity', () => {
    cy.get('.activity-list').should('be.visible');
    cy.get('.activity-item').should('have.length.at.least', 1);
  });

  it('should show system alerts', () => {
    cy.get('.alerts-section').should('be.visible');
    cy.get('.alert-item').should('have.length.at.least', 1);
  });

  it('should update last updated timestamp', () => {
    cy.get('.last-updated').should('be.visible');
    cy.get('.last-updated').should('contain', 'Last updated:');
  });
});
