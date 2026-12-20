// Supaya Node bisa memuat import tanpa akhiran ".ts" seperti Vite.
// Author : Zainul - Engineer PT. Elmecon Multikencana
import { registerHooks } from 'node:module';
registerHooks({
  resolve(spec, ctx, next) {
    try { return next(spec, ctx); } catch (e) { if (spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(spec + '.ts', ctx); throw e; }
  },
});
