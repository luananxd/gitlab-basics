# The first pipeline

## What will change?

We’ll add `.gitlab-ci.yml` to the project. By the end of the lesson, a push to `feature/checks` will give us a pipeline
with two stages in **Build > Pipelines**. Look for four jobs under `code quality` and one under `tests`. Both copies of
Weathever will stay as they are.

## From the Makefile to a pipeline

Let’s say someone spots a typo in the German forecast. We fix one word, push the change and open GitLab. There’s our
commit. But there’s no sign of the checks we put in the [Makefile](04_automating_deployment_with_make.md).

So far, we’ve run those checks in two ways. We can run `make code_quality` on its own, or let `make deploy_test` run it
for us. Either way, someone has to start it.

We could put a sticky note on the monitor :) Or we could ask GitLab to run the checks on every push and show the results
right next to the commit.

Let’s start with the commands in our [Makefile](../Makefile). When `make code_quality` fails, we have to read the output
to see which check failed. In GitLab, we can give each check its own _job_.

A job has a name and a list of commands. We’ll call our first job `linting`. It will install the dependencies and run
the linter. If either command fails, GitLab marks `linting` as failed. Now we know which log to open.

The linter and the formatting check can run at the same time. Neither one needs the result of the other. We’ll put them
in the same _stage_, along with the checks for types and dead code. Let’s call this stage `code quality`.

Now imagine the unit tests take ten minutes. If we can catch a formatting error in ten seconds, we might want to fix it
before we spend time on the tests. So we’ll put the tests in a second stage called `tests`. By default, GitLab waits for
all the jobs in one stage to pass before it starts the next one.

Together, these jobs and stages make up our [_pipeline_](https://docs.gitlab.com/ci/pipelines/). Each time we push a
change, GitLab can run the whole pipeline for that commit. Here’s what ours will look like.

| Stage | `code quality`                            | `tests`      |
| ----- | ----------------------------------------- | ------------ |
| Jobs  | `linting`, `format`, `types`, `dead code` | `unit tests` |

Who actually runs the commands? A _runner_ is a program that picks up a job, runs its commands and sends the result back
to GitLab. In this course, we’ll use a [runner hosted by GitLab](https://docs.gitlab.com/ci/runners/hosted_runners/). If
you’d like to run your own, you can [install GitLab Runner](https://docs.gitlab.com/runner/install/) and
[register it](https://docs.gitlab.com/runner/register/).

## How does a job know which branch I pushed to?

In our Makefile, we used `SERVER` in several commands. When we wanted to use a different server, we only had to change
one value. A _CI/CD variable_ works much the same way. It has a name and a value, and we can use that name in our jobs.

We can define our own variables, but GitLab already knows which branch I pushed to and which commit it’s checking. It
gives us this information through [_predefined variables_](https://docs.gitlab.com/ci/variables/predefined_variables/).
Here are three we’ll use today.

| Variable              | What it tells us                            | Example          |
| --------------------- | ------------------------------------------- | ---------------- |
| `CI_PIPELINE_SOURCE`  | What triggered the pipeline                 | `push`           |
| `CI_COMMIT_BRANCH`    | The branch name in a branch pipeline        | `feature/checks` |
| `CI_COMMIT_SHORT_SHA` | The first eight characters of the commit ID | `a1b2c3d4`       |

Let’s try one. In a shell command, we put `$` before the variable name to read its value. If I push to `feature/checks`,
what will `echo "Branch $CI_COMMIT_BRANCH"` print?

## Run the linter

In your fork, start `feature/checks` from the code you deployed in [lesson 4](04_automating_deployment_with_make.md),
including the new colors. You can find the finished pipeline in `lesson_5`.

Create `.gitlab-ci.yml` in the project root, next to the Makefile. GitLab reads this file to find out which jobs to run.
We’ll write it in _YAML_. Use spaces for indentation. We can leave the tabs in the Makefile :)

Let’s start with just the linter.

```yaml
stages:
  - code quality

linting:
  stage: code quality
  image: node:24-alpine
  script:
    - echo "Branch $CI_COMMIT_BRANCH"
    - npm ci
    - npm run lint:check
```

See the difference between `stages` and `stage`? The first lists the stages in order. The second tells GitLab which
stage the `linting` job belongs to.

The runner uses `image` to start a fresh container with Node.js 24 and npm. It gets a copy of our code, but the
`node_modules` folder is still on our computer. So after we print the branch name, we run `npm ci` to install the
dependencies from `package-lock.json`. Then we can run the linter.

Push the change to `feature/checks` and open **Build > Pipelines** in your fork. Find your commit, open the pipeline and
click **linting**. You’re looking at the _job log_. Can you find `Branch feature/checks` in it? GitLab filled in the
branch name for us.

If the job passed, congratulations! You’ve just run your first pipeline. If it failed, look for the command that failed
in the log. Try it on your computer, fix the problem and push the fix.

## Add the rest of the checks

Let’s add the other three code quality checks and the unit tests. We’ll leave the build and the browser tests for later.

All five jobs need Node.js and the project dependencies. We can put the settings they share in `default`. The runner
will run the commands in `before_script` before each job’s own `script`.

Replace the contents of `.gitlab-ci.yml` with this version. We can leave out the `echo` for now.

```yaml
default:
  image: node:24-alpine
  before_script:
    - npm ci

stages:
  - code quality
  - tests

linting:
  stage: code quality
  script:
    - npm run lint:check

format:
  stage: code quality
  script:
    - npm run format:check

types:
  stage: code quality
  script:
    - npm run types

dead code:
  stage: code quality
  script:
    - npm run dead-code:check

unit tests:
  stage: tests
  script:
    - npm run test:unit
```

Push the change and open the new pipeline. The four jobs in `code quality` can run _in parallel_ if enough runners are
available. Keep an eye on `unit tests` while they run.

Let’s say three checks finish in 20 seconds and the last one takes a minute. Even if the first three pass, the tests
wait the full minute. If `format` fails, GitLab skips the tests. We save some time on that run, but we have to push the
fix before we know if the tests pass.

There’s one more thing to look for. Open the logs of two jobs and find `npm ci`. We wrote that command once, in
`default`. Each job runs it in a fresh container. That’s **five installs** when all five jobs run.

## When should GitLab create a pipeline?

I use `feature/` branches to work on new features and `release/` branches to prepare a release. Let’s run the checks
only when we push to one of these branches.

We used `CI_COMMIT_BRANCH` in a job. GitLab also knows the branch name and the pipeline source before it creates the
pipeline. That means we can use these variables to decide whether to create one at all.

Add this block at the top of `.gitlab-ci.yml`, above `default`. Keep the rest of the file.

```yaml
workflow:
  rules:
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH =~ /^feature\/.+$/'
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH =~ /^release\/.+$/'
    - when: never
```

GitLab reads [_workflow rules_](https://docs.gitlab.com/ci/yaml/workflow/) from top to bottom. The first match decides
whether GitLab creates the pipeline. Let’s read the first rule together.

- `$CI_PIPELINE_SOURCE == "push"` asks if someone pushed a branch or a tag.
- `&&` means both conditions must be true.
- `$CI_COMMIT_BRANCH =~ /^feature\/.+$/` checks the branch name. The _regular expression_ after `=~` means the name must
  start with `feature/` and have something after the slash.

The second rule does the same for `release/`. If neither rule matches, GitLab reaches `when: never` and skips the
pipeline.

| What we do                                | Will GitLab create a pipeline? |
| ----------------------------------------- | ------------------------------ |
| Push to `feature/checks`                  | Yes                            |
| Push to `release/1.0`                     | Yes                            |
| Push to `master`                          | No                             |
| Start one with **New pipeline** in the UI | No                             |

Both branches run the same checks for now. Later we’ll add jobs that build and deploy the app only on `release/`
branches.

## Print the commit ID in the job log

By now we have several pipelines for `feature/checks`. Open two of them in separate tabs and you’ll see the same branch
name in both. The commit ID tells us which version of the code each pipeline checked.

Let’s use `$CI_COMMIT_SHORT_SHA`. Add one line to the `linting` job, just before `npm run lint:check`.

```yaml
linting:
  stage: code quality
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check
```

Push the change to `feature/checks` and open the latest pipeline. Click **linting** and find the line that starts with
`Checking`. Does the ID match the first eight characters of the commit ID on the pipeline page?

## Conclusion

We can take that sticky note off the monitor :) Now a push to `feature/checks` is enough to start the checks. If one
fails, we can go straight from the commit to the job log.

Keep the latest pipeline open. In the next lesson, we’ll use its logs to see where we can save some time.
