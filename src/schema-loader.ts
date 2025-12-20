import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Schema loader for CityJSON specifications
 * Loads and parses JSON schema files for different CityJSON versions
 */
export class SchemaLoader {
  private schemas: Map<string, any> = new Map();
  private schemaPath: string;

  constructor() {
    // Path to the cityjson-specs submodule
    this.schemaPath = join(__dirname, "../schemas/cityjson-specs/schemas");
  }

  /**
   * Load a schema file and cache it
   */
  private loadSchema(filename: string): any {
    if (this.schemas.has(filename)) {
      return this.schemas.get(filename);
    }

    const filePath = join(this.schemaPath, filename);
    const content = readFileSync(filePath, "utf-8");
    const schema = JSON.parse(content);
    this.schemas.set(filename, schema);
    return schema;
  }

  /**
   * Get all city object types from the main schema
   */
  getCityObjectTypes(version: string = "2.0"): string[] {
    const mainSchema = this.loadSchema("cityjson.schema.json");
    const cityObjectsProperty = mainSchema.properties?.CityObjects;

    if (!cityObjectsProperty?.additionalProperties?.oneOf) {
      return [];
    }

    // Extract object type names from $ref paths
    const types = cityObjectsProperty.additionalProperties.oneOf
      .map((ref: any) => {
        const match = ref.$ref?.match(/cityobjects\.schema\.json#\/(.+)/);
        return match ? match[1] : null;
      })
      .filter((type: string | null) => type !== null);

    return types;
  }

  /**
   * Get the schema definition for a specific city object type
   */
  getCityObjectSchema(objectType: string, version: string = "2.0"): any {
    const objectsSchema = this.loadSchema("cityobjects.schema.json");

    if (!objectsSchema[objectType]) {
      throw new Error(`Unknown city object type: ${objectType}`);
    }

    return this.resolveSchema(objectsSchema[objectType], objectsSchema);
  }

  /**
   * Get geometry types available in CityJSON
   */
  getGeometryTypes(version: string = "2.0"): string[] {
    const geomSchema = this.loadSchema("geomprimitives.schema.json");

    // Geometry types are top-level definitions in the schema
    return Object.keys(geomSchema).filter(key =>
      !key.startsWith("_") &&
      !key.startsWith("$") &&
      key !== "title" &&
      key !== "Semantics"
    );
  }

  /**
   * Get the schema definition for a specific geometry type
   */
  getGeometrySchema(geometryType: string, version: string = "2.0"): any {
    const geomSchema = this.loadSchema("geomprimitives.schema.json");

    if (!geomSchema[geometryType]) {
      throw new Error(`Unknown geometry type: ${geometryType}`);
    }

    return geomSchema[geometryType];
  }

  /**
   * Resolve allOf, oneOf schemas to get complete definition
   */
  private resolveSchema(schema: any, context: any): any {
    const resolved: any = {};

    // Handle allOf - merge all schemas
    if (schema.allOf) {
      for (const subSchema of schema.allOf) {
        const resolvedSub = this.resolveReference(subSchema, context);
        Object.assign(resolved, this.resolveSchema(resolvedSub, context));
      }
      return resolved;
    }

    // Copy all properties from the schema
    Object.assign(resolved, schema);

    // Resolve $ref if present
    if (schema.$ref) {
      const referenced = this.resolveReference(schema, context);
      Object.assign(resolved, referenced);
      delete resolved.$ref;
    }

    return resolved;
  }

  /**
   * Resolve a $ref reference
   */
  private resolveReference(schema: any, context: any): any {
    if (!schema.$ref) {
      return schema;
    }

    const ref = schema.$ref;

    // Handle internal references (e.g., #/Building)
    if (ref.startsWith("#/")) {
      const path = ref.substring(2);
      return context[path] || {};
    }

    // Handle external references (e.g., geomprimitives.schema.json#/Solid)
    const [filename, anchor] = ref.split("#");
    if (filename) {
      const externalSchema = this.loadSchema(filename);
      if (anchor) {
        const path = anchor.substring(1);
        return externalSchema[path] || {};
      }
      return externalSchema;
    }

    return {};
  }

  /**
   * Format schema information for display
   */
  formatObjectTypeInfo(objectType: string, version: string = "2.0"): string {
    try {
      const schema = this.getCityObjectSchema(objectType, version);
      const geomSchema = this.loadSchema("geomprimitives.schema.json");

      let info = `# ${objectType}\n\n`;
      info += `**CityJSON Version:** ${version}\n\n`;

      // Get allowed geometry types
      if (schema.properties?.geometry?.items?.oneOf) {
        info += `## Allowed Geometry Types\n\n`;
        const geomTypes = schema.properties.geometry.items.oneOf
          .map((ref: any) => {
            const match = ref.$ref?.match(/geomprimitives\.schema\.json#\/(.+)/);
            return match ? `- ${match[1]}` : null;
          })
          .filter((t: string | null) => t !== null);
        info += geomTypes.join("\n") + "\n\n";
      }

      // Get description and properties
      if (schema.description) {
        info += `## Description\n\n${schema.description}\n\n`;
      }

      // Show schema structure
      info += `## Schema Definition\n\n`;
      info += "```json\n";
      info += JSON.stringify(schema, null, 2);
      info += "\n```\n";

      return info;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Format geometry type information for display
   */
  formatGeometryTypeInfo(geometryType: string, version: string = "2.0"): string {
    try {
      const schema = this.getGeometrySchema(geometryType, version);

      let info = `# ${geometryType}\n\n`;
      info += `**CityJSON Version:** ${version}\n\n`;

      if (schema.description) {
        info += `## Description\n\n${schema.description}\n\n`;
      }

      info += `## Schema Definition\n\n`;
      info += "```json\n";
      info += JSON.stringify(schema, null, 2);
      info += "\n```\n";

      return info;
    } catch (error) {
      throw error;
    }
  }
}
