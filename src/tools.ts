import { Octokit } from "@octokit/rest";

/**
 * Pure tool functions — business logic only, no MCP dependency.
 * Each function is registered as an MCP tool in index.ts.
 *
 * This separation makes tools easy to unit test without MCP infrastructure.
 */

const octokit = new Octokit({
  auth: process.env.GITHUB_API_TOKEN,
});

interface GithubIssueResult {
  [key: string]: unknown;
  issues: string;
}

type STATE_TYPE = "open" | "closed" | "all";

export async function githubIssues(
  owner: string,
  repo: string,
  state: STATE_TYPE,
): Promise<GithubIssueResult> {
  console.log(`Fetching ${state} issues for ${owner}/${repo}...`);
  const { data: issues } = await octokit.issues.listForRepo({
    owner,
    repo,
    state,
    per_page: 10,
  });
  const list = issues
    .filter((i) => !i.pull_request)
    .map((i) => `#${i.number}: ${i.title}`)
    .join("\n");
  return { issues: list || "No issues found." };
}

interface IssueTriageResult {
  [key: string]: unknown;
  message: string;
  label: string;
}

export async function issueTriage(
  owner: string,
  repo: string,
  issue_number: number,
): Promise<IssueTriageResult> {
  console.log(`Fetching issue #${issue_number} for ${owner}/${repo}...`);
  const { data: issue } = await octokit.issues.get({
    owner,
    repo,
    issue_number,
  });

  const label = (issue.title + (issue.body || "")).toLowerCase().includes("bug")
    ? "bug"
    : "enhancement";

  await octokit.issues.addLabels({
    owner,
    repo,
    issue_number,
    labels: [label],
  });

  return {
    message: `Issue #${issue_number} labeled as: ${label}`,
    label,
  };
}

interface AddCommentResult {
  [key: string]: unknown;
  status: string;
  message: string;
}

export async function addComment(
  owner: string,
  repo: string,
  issue_number: number,
  comment: string,
): Promise<AddCommentResult> {
  await octokit.issues.createComment({
    owner,
    repo,
    issue_number,
    body: comment,
  });
  return {
    status: "success",
    message: `Comment added to issue #${issue_number}`,
  };
}
