describe('3D Data Visualization Component', () => {
  beforeEach(() => {
    cy.navigateTo('visualization');
  });

  it('should display the 3D visualization canvas', () => {
    cy.waitForVisualization();
    cy.get('canvas').should('be.visible');
    cy.get('.visualization-canvas').should('be.visible');
  });

  it('should show controls panel', () => {
    cy.get('.controls-panel').should('be.visible');
    cy.get('h2').should('contain', 'Global User Interaction Data');
  });

  it('should have interactive controls', () => {
    // Test particle size control
    cy.get('input[type="range"]').first().should('be.visible');
    cy.get('input[type="range"]').first().invoke('val', 2).trigger('input');
    
    // Test animation speed control
    cy.get('input[type="range"]').eq(1).should('be.visible');
    cy.get('input[type="range"]').eq(1).invoke('val', 1.5).trigger('input');
    
    // Test color scheme selection
    cy.get('select').should('be.visible');
    cy.get('select').select('heatmap');
  });

  it('should display statistics', () => {
    cy.get('.stats').should('be.visible');
    cy.get('.stat').should('have.length.at.least', 3);
    cy.get('.stat-label').should('contain', 'Total Data Points');
    cy.get('.stat-label').should('contain', 'Active Regions');
    cy.get('.stat-label').should('contain', 'Avg Value');
  });

  it('should handle canvas interactions', () => {
    cy.waitForVisualization();
    
    // Test mouse interactions on canvas
    cy.get('canvas')
      .trigger('mousedown', { which: 1, pageX: 100, pageY: 100 })
      .trigger('mousemove', { which: 1, pageX: 200, pageY: 200 })
      .trigger('mouseup');
    
    // Test wheel zoom
    cy.get('canvas').trigger('wheel', { deltaY: -100 });
  });

  it('should toggle connections visibility', () => {
    cy.get('input[type="checkbox"]').should('be.visible');
    cy.get('input[type="checkbox"]').uncheck();
    cy.get('input[type="checkbox"]').check();
  });

  it('should be responsive on mobile', () => {
    cy.viewport(375, 667);
    cy.get('.visualization-container').should('be.visible');
    cy.get('.controls-panel').should('be.visible');
  });
});
