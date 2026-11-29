import { baseConfig } from '@gdkriti/config/eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(baseConfig, globalIgnores(['src/generated/**']));
