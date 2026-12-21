import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fs from 'fs';
import path from 'path';

// 테스트 실행 증적을 브라우저별·스크립트별로 쌓는다.
//   evidence/<실행시각>/<브라우저>/<스크립트명>/<테스트명>_<결과>.png (+ 실패 시 영상·trace)
//   evidence/<실행시각>/index.csv  — 증적 목록(엑셀에서 바로 열림)
// 켜기: 환경변수 QA_EVIDENCE=1 (playwright.config.ts 가 이때 screenshot 'on' 으로 바꿈).
// 스크린샷은 Playwright 가 테스트 끝에 찍은 첨부 파일을 복사만 한다(테스트 코드 수정 없음, 원본 그대로).

const ROOT = process.env.QA_EVIDENCE_DIR || 'evidence';

// 윈도우 파일명 금지문자·끝 공백/마침표 제거, 너무 길면 자름
export function safeName(name: string, max = 80): string {
  const cleaned = name.replace(/[\\/:*?"<>|\r\n\t]/g, '_').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
  return (cleaned || 'untitled').slice(0, max);
}

// 2026-12-21_2246 (로컬 시각)
export function runStamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

// 스크립트명 = spec 파일 이름에서 .spec.ts / .setup.ts / .ts 를 뗀 것
export function scriptName(file: string): string {
  return path.basename(file).replace(/\.(spec|test|setup)\.[cm]?[jt]s$/, '').replace(/\.[cm]?[jt]s$/, '');
}

// describe 가 있으면 "describe > 테스트" 로 이름이 겹치지 않게
export function testName(test: TestCase): string {
  // titlePath: ['', 프로젝트, 파일, describe..., 테스트]
  return test.titlePath().slice(3).join(' > ');
}

// 파일명에서 " @regression" 같은 태그는 뺀다(목록 CSV 에는 원래 이름 그대로)
export function stripTags(title: string): string {
  return title.replace(/\s+@[\w-]+/g, '').trim();
}

function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

class EvidenceReporter implements Reporter {
  private runDir = '';
  private rows: string[][] = [];

  onBegin(_config: FullConfig) {
    this.runDir = path.resolve(ROOT, runStamp());
    fs.mkdirSync(this.runDir, { recursive: true });
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const project = test.parent.project()?.name || 'default';
    const script = scriptName(test.location.file);
    const title = testName(test);
    const retry = result.retry > 0 ? `_retry${result.retry}` : '';
    const base = `${safeName(stripTags(title).replace(/ > /g, ' - '))}_${result.status}${retry}`;
    const dir = path.join(this.runDir, safeName(project), safeName(script));

    const saved: string[] = [];
    let shotIndex = 0;
    for (const a of result.attachments) {
      if (!a.path || !fs.existsSync(a.path)) continue;
      let suffix: string;
      if (a.contentType === 'image/png' && a.name === 'screenshot') {
        suffix = shotIndex++ === 0 ? '.png' : `_${shotIndex}.png`;
      } else if (a.contentType.startsWith('video/')) {
        suffix = path.extname(a.path) || '.webm';
      } else if (a.name === 'trace') {
        suffix = '_trace.zip';
      } else {
        continue; // 스냅샷 비교 이미지·진단 텍스트 등은 HTML 리포트에서 봄
      }
      fs.mkdirSync(dir, { recursive: true });
      const dest = path.join(dir, base + suffix);
      fs.copyFileSync(a.path, dest);
      saved.push(path.relative(this.runDir, dest).split(path.sep).join('/'));
    }

    this.rows.push([
      project,
      script,
      title,
      result.status,
      String(result.retry),
      String(Math.round(result.duration / 100) / 10),
      saved.join(' | ') || '(증적 없음)',
    ]);
  }

  onEnd(_result: FullResult) {
    if (!this.runDir) return;
    const header = ['브라우저', '스크립트', '테스트', '결과', '재시도', '소요(초)', '증적 파일'];
    const csv = [header, ...this.rows].map(r => r.map(csvCell).join(',')).join('\r\n');
    // BOM: 엑셀에서 한글 안 깨지게
    fs.writeFileSync(path.join(this.runDir, 'index.csv'), '\uFEFF' + csv + '\r\n');
    const files = this.rows.filter(r => r[6] !== '(증적 없음)').length;
    console.log(`\n[증적] ${this.rows.length}건 중 ${files}건 저장 → ${path.relative(process.cwd(), this.runDir)}`);
  }

  printsToStdio() {
    return false;
  }
}

export default EvidenceReporter;
