describe('Candidates Management', () => {
  beforeEach(() => {
    cy.navigateTo('candidates');
  });

  it('should display candidates portal', () => {
    cy.get('h1').should('contain', 'Candidate Management');
    cy.get('.header-actions').should('be.visible');
  });

  it('should show application metrics', () => {
    cy.get('.metrics-grid').should('be.visible');
    cy.get('.metric-card').should('have.length.at.least', 4);
  });

  it('should display applications table', () => {
    cy.get('.applications-table').should('be.visible');
    cy.get('table').should('be.visible');
    cy.get('thead th').should('have.length.at.least', 8);
  });

  it('should filter applications by search', () => {
    cy.get('input[placeholder*="Search candidates"]').type('Alice');
    cy.get('tbody tr').should('have.length.at.least', 1);
  });

  it('should filter by status', () => {
    cy.get('select').first().select('shortlisted');
    cy.get('tbody tr').should('be.visible');
  });

  it('should filter by position', () => {
    cy.get('select').eq(1).select('Senior Angular Developer');
    cy.get('tbody tr').should('be.visible');
  });

  it('should filter by experience level', () => {
    cy.get('select').eq(2).select('3-5');
    cy.get('tbody tr').should('be.visible');
  });

  it('should sort applications', () => {
    cy.get('select').last().select('rating');
    cy.get('tbody tr').should('be.visible');
  });

  it('should select applications', () => {
    cy.get('input[type="checkbox"]').first().check();
    cy.get('tr.selected').should('be.visible');
  });

  it('should select all applications', () => {
    cy.get('label').contains('Select All').click();
    cy.get('input[type="checkbox"]').should('be.checked');
  });

  it('should view application details', () => {
    cy.get('button').contains('View').first().click();
    cy.get('.modal-overlay').should('be.visible');
    cy.get('.modal-content').should('be.visible');
  });

  it('should update application status', () => {
    cy.get('.status-select').first().select('shortlisted');
    // Verify status update (this would depend on implementation)
  });

  it('should schedule interview', () => {
    cy.get('button').contains('Interview').first().click();
    // Verify interview scheduling (this would depend on implementation)
  });

  it('should close modal', () => {
    cy.get('button').contains('View').first().click();
    cy.get('.modal-overlay').should('be.visible');
    cy.get('button').contains('×').click();
    cy.get('.modal-overlay').should('not.exist');
  });

  it('should clear filters', () => {
    cy.get('input[placeholder*="Search candidates"]').type('test');
    cy.get('select').first().select('pending');
    cy.get('button').contains('Clear').click();
    cy.get('input[placeholder*="Search candidates"]').should('have.value', '');
  });
});
