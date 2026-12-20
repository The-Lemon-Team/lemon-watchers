#!/usr/bin/env node
import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT_DIR = process.cwd();
const REMOTE_HOST_IP = process.env.REMOTE_HOST_IP || '192.168.1.100';
const REMOTE_DOCKER_HOST = process.env.REMOTE_DOCKER_HOST || `tcp://${REMOTE_HOST_IP}:2375`;
const STAGE_DIR = path.join(ROOT_DIR, '.docker-stage', '@lemon');
const LEMON_ACTIONS_PACKAGES = path.resolve(ROOT_DIR, '../lemon-actions/packages');
const LEMON_SEASONS_PACKAGES = path.resolve(ROOT_DIR, '../lemon-seasons/packages');

const LINKED_PACKAGES = [
  { name: 'core-combinator', base: LEMON_ACTIONS_PACKAGES, dir: 'core-combinator' },
  { name: 'core-combinator-sdk', base: LEMON_ACTIONS_PACKAGES, dir: 'core-combinator-sdk' },
  { name: 'ai-neurons', base: LEMON_ACTIONS_PACKAGES, dir: 'lemon-ai-neurons' },
  { name: 'media-hub-neurons', base: LEMON_ACTIONS_PACKAGES, dir: 'lemon-media-hub-neurons' },
  { name: 'seasons-sdk', base: LEMON_SEASONS_PACKAGES, dir: 'seasons-sdk' },
];

function getRemoteDockerEnv() {
  const env = { ...process.env };
  delete env.HTTP_PROXY;
  delete env.HTTPS_PROXY;
  delete env.http_proxy;
  delete env.https_proxy;
  env.NO_PROXY = `${REMOTE_HOST_IP},localhost,127.0.0.1`;
  env.DOCKER_HOST = REMOTE_DOCKER_HOST;
  return env;
}

function runLocal(cmd, cwd = ROOT_DIR) {
  execSync(cmd, { cwd, stdio: 'inherit', encoding: 'utf-8' });
}

function runRemoteCompose(args) {
  execSync(`docker compose -p lemon-watchers ${args}`, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    encoding: 'utf-8',
    env: getRemoteDockerEnv(),
  });
}

function stageLinkedPackages() {
  fs.rmSync(path.join(ROOT_DIR, '.docker-stage'), { recursive: true, force: true });
  fs.mkdirSync(STAGE_DIR, { recursive: true });

  for (const pkg of LINKED_PACKAGES) {
    const srcDir = path.join(pkg.base, pkg.dir);
    const dstDir = path.join(STAGE_DIR, pkg.name);
    if (!fs.existsSync(path.join(srcDir, 'dist'))) {
      throw new Error(`Missing dist/ for ${pkg.name} in ${srcDir}. Run build in lemon-actions first.`);
    }
    fs.mkdirSync(dstDir, { recursive: true });
    fs.copyFileSync(path.join(srcDir, 'package.json'), path.join(dstDir, 'package.json'));
    fs.cpSync(path.join(srcDir, 'dist'), path.join(dstDir, 'dist'), { recursive: true });
  }
}

function cleanupStage() {
  fs.rmSync(path.join(ROOT_DIR, '.docker-stage'), { recursive: true, force: true });
}

function printStatus() {
  console.log(`\n🍋 LEMON-WATCHERS — УДАЛЁННЫЙ СТЕНД (${REMOTE_DOCKER_HOST})`);
  runRemoteCompose('ps -a');
  console.log(`  Watchers API: http://${REMOTE_HOST_IP}:3070/health`);
  console.log(`  Watchers DB:  ${REMOTE_HOST_IP}:5437 (db: lemon_watchers)\n`);
}

function main() {
  const cmd = process.argv[2] || 'status';
  if (cmd === 'status') {
    printStatus();
    return;
  }

  if (cmd === 'deploy') {
    console.log('🏗️ Сборка lemon-watchers (backend + Angular frontend)...');
    runLocal('pnpm run build');
    stageLinkedPackages();
    try {
      console.log(`🐳 Деплой lemon-watchers на ${REMOTE_DOCKER_HOST}...`);
      runRemoteCompose('up -d --build');
    } finally {
      cleanupStage();
    }
    printStatus();
    return;
  }

  console.error(`Неизвестная команда: ${cmd}. Доступны: status, deploy`);
  process.exit(1);
}

main();
