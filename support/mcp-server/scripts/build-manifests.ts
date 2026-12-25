#!/usr/bin/env tsx

import { writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { glob } from 'glob';
import type { Package } from 'custom-elements-manifest';
import { readJsonFile } from '../src/utils/filesystem.js';
import { extractComponentInfo, type ComponentInfo } from '../src/utils/manifest.js';

interface PackageJson {
  name: string;
  customElements?: string;
  devDependencies?: Record<string, string>;
}

interface CombinedManifest {
  components: ComponentInfo[];
  buildTime: string;
}

async function buildCombinedManifest(): Promise<void> {
  console.log('Building combined manifest from custom-elements.json files...');

  const workspaceRoot = resolve(process.cwd(), '../..');
  const server = await readJsonFile<PackageJson>(resolve(process.cwd(), 'package.json'));
  const packageFiles = await glob('packages/*/package.json', { cwd: workspaceRoot });

  const components: ComponentInfo[] = [];

  for (const packageFile of packageFiles.sort()) {
    const component = await readJsonFile<PackageJson>(resolve(workspaceRoot, packageFile));
    if (!component?.customElements) continue;

    // Turbo builds what this package depends on first, and nothing else. A
    // component left out would be here or not depending on which build won, so
    // it is an error every time rather than a gap some of the time.
    if (!server?.devDependencies?.[component.name]) {
      throw new Error(
        `${component.name} is not in the MCP server's devDependencies, so its manifest may not ` +
          `be built yet. Add "${component.name}": "workspace:*".`,
      );
    }

    const packagePath = dirname(packageFile);
    const manifestPath = join(packagePath, component.customElements);
    console.log(`Processing ${manifestPath}...`);

    const manifest = await readJsonFile<Package>(resolve(workspaceRoot, manifestPath));
    if (!manifest) {
      throw new Error(`${manifestPath} is missing. Run \`pnpm build\` from the workspace root.`);
    }

    const componentInfos = extractComponentInfo(manifest, basename(packagePath), packagePath);
    components.push(...componentInfos);

    console.log(`  Found ${componentInfos.length} components`);
  }

  const combinedManifest: CombinedManifest = {
    components,
    buildTime: new Date().toISOString(),
  };

  const outputDir = resolve(process.cwd(), 'dist');
  const outputPath = resolve(outputDir, 'combined-manifest.json');

  await mkdir(outputDir, { recursive: true });
  await writeFile(outputPath, JSON.stringify(combinedManifest, null, 2));

  console.log(`Combined manifest written to: ${outputPath}`);
  console.log(`Total components: ${components.length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildCombinedManifest().catch((error) => {
    console.error('Failed to build combined manifest:', error);
    process.exit(1);
  });
}

export { buildCombinedManifest };
