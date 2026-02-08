const { execSync } = require('child_process');
const fs = require('fs');

// ShipPlus: AI-powered pre-flight checks for git commits
class ShipPlus {
  constructor() {
    this.severityThreshold = 7; // Block commits above this score
  }

  // Capture staged changes from git
  getStagedDiff() {
    try {
      return execSync('git diff --cached', { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    } catch (e) {
      console.error('Error: Not a git repository or no staged changes');
      process.exit(1);
    }
  }

  // AI analysis engine (local pattern matching - replace with LLM API)
  analyzeDiff(diff) {
    if (!diff.trim()) return [];
    
    const issues = [];
    const riskPatterns = [
      { regex: /password|apikey|secret|token\s*=/i, type: 'security', severity: 9, desc: 'Hardcoded secret detected' },
      { regex: /delete|drop|remove.*table/i, type: 'breaking', severity: 8, desc: 'Destructive database operation' },
      { regex: /function\s+\w+\s*\([^)]*?\)\s*{/g, type: 'breaking', severity: 6, desc: 'Function signature change' }
    ];

    const lines = diff.split('\n');
    lines.forEach((line, idx) => {
      if (!line.startsWith('+') || line.startsWith('+++')) return;
      
      riskPatterns.forEach(rule => {
        if (rule.regex.test(line)) {
          issues.push({
            line: idx + 1,
            type: rule.type,
            severity: rule.severity,
            desc: rule.desc,
            code: line.substring(1).trim().substring(0, 60)
          });
        }
      });
    });

    return issues;
  }

  // Generate autofix patches
  generatePatch(issue) {
    if (issue.type === 'security') {
      return `// SECURITY FIX: Move to env variable\n// ${issue.code.replace(/=.*/, '= process.env.SECRET;')}`;
    }
    return `// BREAKING CHANGE REVIEW REQUIRED: ${issue.desc}`;
  }

  // Main execution pipeline
  run() {
    console.log('🚀 ShipPlus: Analyzing staged changes...\n');
    
    const diff = this.getStagedDiff();
    const issues = this.analyzeDiff(diff);
    
    if (issues.length === 0) {
      console.log('✅ No risks detected. Safe to ship!');
      return process.exit(0);
    }

    let maxSeverity = 0;
    issues.forEach(issue => {
      maxSeverity = Math.max(maxSeverity, issue.severity);
      const icon = issue.type === 'security' ? '🔒' : '⚡';
      console.log(`${icon} [SEV-${issue.severity}] Line ${issue.line}: ${issue.desc}`);
      console.log(`   Code: ${issue.code}`);
      console.log(`   Patch: ${this.generatePatch(issue)}\n`);
    });

    if (maxSeverity >= this.severityThreshold && !process.argv.includes('--force')) {
      console.error(`❌ Commit blocked: Found severity ${maxSeverity} issues. Use --force to override.`);
      process.exit(1);
    }
    
    console.log('⚠️  Warning: High severity issues detected. Proceed with caution.');
    process.exit(0);
  }
}

// Hook entry point
new ShipPlus().run();