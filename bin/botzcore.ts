#!/usr/bin/env bun
// botzcore's command line: for now, what a plugin is made with.

import { run } from '../src/main.ts';

process.exit(await run(process.argv.slice(2)));
