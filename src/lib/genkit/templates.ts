// lib/genkit/templates.ts

// Define a type for better structure and potential extensibility
interface EstimateTemplate {
  description: string;
  type: 'MATERIAL' | 'LABOR' | 'COST'; // Match EstimateItemSchema types
  // Optional defaults?
  // quantity?: number;
  // unitCost?: number;
}

// Store templates with structure
export const estimateTemplates: Record<string, EstimateTemplate[]> = {
  'Bathroom Renovation': [
    { description: 'Demolition Labor', type: 'LABOR' },
    { description: 'Tile - Floor', type: 'MATERIAL' },
    { description: 'Tile - Shower Walls', type: 'MATERIAL' },
    { description: 'Grout & Thinset', type: 'MATERIAL' },
    { description: 'New Shower Valve', type: 'MATERIAL' },
    { description: 'Plumbing Labor - Rough-in', type: 'LABOR' },
    { description: 'Vanity Cabinet', type: 'MATERIAL' },
    { description: 'Countertop', type: 'MATERIAL' },
    { description: 'Sink & Faucet', type: 'MATERIAL' },
    { description: 'Toilet', type: 'MATERIAL' },
    { description: 'Plumbing Labor - Fixture Install', type: 'LABOR' },
    { description: 'Lighting Fixture', type: 'MATERIAL' },
    { description: 'Electrical Labor', type: 'LABOR' },
    { description: 'Paint', type: 'MATERIAL' },
    { description: 'Painting Labor', type: 'LABOR' },
    { description: 'Permit Fee', type: 'COST' },
    { description: 'Waste Disposal', type: 'COST' },
  ],
  'Roof Repair': [
    { description: 'Inspection Fee', type: 'COST' },
    { description: 'Shingles (per square)', type: 'MATERIAL' },
    { description: 'Underlayment', type: 'MATERIAL' },
    { description: 'Flashing', type: 'MATERIAL' },
    { description: 'Roofing Nails', type: 'MATERIAL' },
    { description: 'Labor - Tear Off', type: 'LABOR' },
    { description: 'Labor - Installation', type: 'LABOR' },
    { description: 'Disposal Fee', type: 'COST' },
    { description: 'Sealant/Caulk', type: 'MATERIAL' },
  ],
  'Kitchen Remodel': [
    { description: 'Demolition Labor', type: 'LABOR' },
    { description: 'Cabinet Installation Labor', type: 'LABOR' },
    { description: 'Base Cabinets', type: 'MATERIAL' },
    { description: 'Wall Cabinets', type: 'MATERIAL' },
    { description: 'Countertop Material', type: 'MATERIAL' },
    { description: 'Countertop Fabrication/Install Labor', type: 'LABOR' },
    { description: 'Backsplash Tile', type: 'MATERIAL' },
    { description: 'Backsplash Installation Labor', type: 'LABOR' },
    { description: 'Sink', type: 'MATERIAL' },
    { description: 'Faucet', type: 'MATERIAL' },
    { description: 'Plumbing Labor - Rough-in & Fixtures', type: 'LABOR' },
    { description: 'Flooring Material', type: 'MATERIAL' },
    { description: 'Flooring Installation Labor', type: 'LABOR' },
    { description: 'Appliance Installation Labor', type: 'LABOR' },
    { description: 'Lighting Fixtures', type: 'MATERIAL' },
    { description: 'Electrical Labor', type: 'LABOR' },
    { description: 'Paint', type: 'MATERIAL' },
    { description: 'Painting Labor', type: 'LABOR' },
    { description: 'Permit Fee', type: 'COST' },
    { description: 'Waste Disposal', type: 'COST' },
  ],
  // Add more job types and templates as needed
};

/**
 * Retrieves a list of suggested estimate item descriptions for a given job type.
 *
 * @param type The type of job (e.g., "Bathroom Renovation"). Case-sensitive.
 * @returns An array of suggested item descriptions, or an empty array if the type is not found.
 */
export function getTemplateForJobType(type: string): EstimateTemplate[] {
  console.log(`Fetching template for job type: ${type}`);
  const template = estimateTemplates[type];
  if (template) {
    console.log(`Found ${template.length} template items.`);
    return template;
  } else {
    console.log(`No template found for job type: ${type}.`);
    return [];
  }
}
