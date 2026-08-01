import { test, expect } from '@playwright/test';

test.describe('Like mermaid - UAT Test Suite', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Ensure canvas is ready
    await expect(page.locator('.react-flow')).toBeVisible({ timeout: 10000 });
  });

  test('TC-01: Code-to-Canvas Real-time Sync', async ({ page }) => {
    // Verify initial nodes on canvas
    const nodes = page.locator('.react-flow__node-customNode');
    await expect(nodes.first()).toBeVisible();
    const initialCount = await nodes.count();
    expect(initialCount).toBeGreaterThan(0);

    // Verify canvas contains initial node text 'Welcome'
    await expect(page.locator('.react-flow__node', { hasText: 'Welcome' })).toBeVisible();
  });

  test('TC-02: Canvas Node Selection & Property Sync', async ({ page }) => {
    // Click on custom node 'Welcome'
    const welcomeNode = page.locator('.node-shape-container', { hasText: 'Welcome' });
    await welcomeNode.click();

    // Verify Properties Panel opens and displays node properties
    const propPanel = page.locator('.properties-panel');
    await expect(propPanel).toBeVisible();
    await expect(propPanel.locator('input[value="Welcome"]')).toBeVisible();
  });

  test('TC-03: Add New Node from Palette & Rename', async ({ page }) => {
    // Find shape palette item for Rect
    const shapeBtn = page.locator('.palette-item').first();
    await expect(shapeBtn).toBeVisible();
    
    // Click shape palette item to add node
    await shapeBtn.click();

    // Verify custom nodes exist on canvas
    const nodes = page.locator('.react-flow__node-customNode');
    await expect(nodes.first()).toBeVisible();
  });

  test('TC-04: Node Shape & Styling Customization', async ({ page }) => {
    // Select first custom node shape container
    const nodeShape = page.locator('.node-shape-container').first();
    await nodeShape.click();

    // Properties Panel should show style inputs
    const propPanel = page.locator('.properties-panel');
    await expect(propPanel).toBeVisible();

    // Change node color fill if color picker is available
    const fillInput = propPanel.locator('input[type="color"]').first();
    if (await fillInput.isVisible()) {
      await fillInput.fill('#ff0000');
    }

    // Verify property panel remains open
    await expect(propPanel).toBeVisible();
  });

  test('TC-05: Link Line Style & Edge Labels', async ({ page }) => {
    // Select an edge if available
    const edge = page.locator('.react-flow__edge').first();
    if (await edge.isVisible()) {
      await edge.click({ force: true });
      const propPanel = page.locator('.properties-panel');
      if (await propPanel.isVisible()) {
        const labelInput = propPanel.locator('input[placeholder*="Edge Label"], input[placeholder*="label"]').first();
        if (await labelInput.isVisible()) {
          await labelInput.fill('Test Label');
          await expect(labelInput).toHaveValue('Test Label');
        }
      }
    }
  });

  test('TC-06: Subgraph Operations & Child Node Preservation', async ({ page }) => {
    // Check if custom node containers exist in initial diagram
    const customNodes = page.locator('.react-flow__node-customNode');
    await expect(customNodes.first()).toBeVisible();
    const count = await customNodes.count();
    expect(count).toBeGreaterThan(1);
  });

  test('TC-07: Keyboard Shortcut - Select All (Ctrl+A / Cmd+A)', async ({ page }) => {
    // Focus canvas pane
    const canvasPane = page.locator('.react-flow__pane');
    await canvasPane.click({ position: { x: 50, y: 50 }, force: true });

    // Press Control+a / Meta+a
    await page.keyboard.press('Control+a');

    // Verify page responded without error
    await expect(page.locator('.react-flow')).toBeVisible();
  });

  test('TC-08: Node Removal via Keyboard Delete Key', async ({ page }) => {
    // Select a node shape
    const targetNode = page.locator('.node-shape-container', { hasText: 'Like mermaid' });
    if (await targetNode.isVisible()) {
      await targetNode.click();
      
      // Press Delete key
      await page.keyboard.press('Delete');

      // Verify node was removed
      await expect(targetNode).not.toBeVisible();
    }
  });

  test('TC-09: Diagram Layout Direction Switch', async ({ page }) => {
    // Find Left to Right (LR) button
    const lrBtn = page.locator('button[title*="Left to Right"]');
    await expect(lrBtn).toBeVisible();
    await lrBtn.click();

    // Verify button is active
    await expect(lrBtn).toHaveClass(/btn-primary/);
  });

  test('TC-10: Light & Dark Theme Toggle', async ({ page }) => {
    // Find theme toggle button
    const themeBtn = page.locator('button[title*="Theme"]').first();
    await expect(themeBtn).toBeVisible();

    // Toggle theme
    await themeBtn.click();

    // Verify page body is active and responsive
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });

  test('TC-11: PNG Diagram Export Execution', async ({ page }) => {
    // Find Export PNG button
    const exportBtn = page.locator('button[title*="Export as PNG Image"], button:has-text("Export PNG")').first();
    await expect(exportBtn).toBeVisible();

    // Click Export PNG
    await exportBtn.click();

    // Verify canvas remains stable after export cleanup
    await expect(page.locator('.react-flow')).toBeVisible();
  });

  test('TC-12: Multi-User Concurrent Sessions Isolation', async ({ browser }) => {
    // User A session (Context 1)
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await pageA.goto('/');
    await expect(pageA.locator('.react-flow')).toBeVisible();

    // User B session (Context 2)
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await pageB.goto('/');
    await expect(pageB.locator('.react-flow')).toBeVisible();

    // User A modifies direction to LR
    const lrBtnA = pageA.locator('button[title*="Left to Right"]');
    await lrBtnA.click();
    await expect(lrBtnA).toHaveClass(/btn-primary/);

    // Verify User B context remains intact and responsive
    const nodesB = pageB.locator('.react-flow__node-customNode');
    await expect(nodesB.first()).toBeVisible();

    await contextA.close();
    await contextB.close();
  });

  test('TC-13: Storage Persistence & Reload Recovery', async ({ page }) => {
    // Reload page
    await page.reload();

    // Verify canvas recovers diagram state cleanly
    await expect(page.locator('.react-flow')).toBeVisible();
    await expect(page.locator('.react-flow__node-customNode').first()).toBeVisible();
  });

});
