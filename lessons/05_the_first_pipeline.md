# The first pipeline

Remember the [Makefile from the last lesson](04_automating_deployment_with_make.md)? I can run `make code_quality`
before I push my changes. But what if I forget?

Well, I could put a sticky note on my monitor :) Or I could ask GitLab to run the checks every time I push. Let’s try
the second option.

## From the Makefile to a pipeline

Let’s say I’ve just changed the German translation and `make code_quality` failed. Did I mess up the formatting? Or did
I break a test? I have to go through the output to find out.

Look at the commands in our [Makefile](../Makefile). What if we could see a separate result for each check in GitLab?

We can do that with _jobs_. A job is a task with a name and a list of commands. For example, we can call a job `linting`
and ask it to install the dependencies and run the linter. If either command fails, GitLab marks the job as failed. Now
I know which log to open.

Does the linter need to wait for the formatting check? I don’t see why it should. Let’s put them in the same _stage_. A
stage groups jobs that can run at the same time. We’ll call ours `code quality`.

What about the unit tests? Imagine they take ten minutes. If we can spot a typo in ten seconds, why spend ten minutes
running the tests? Let’s put them in a second stage called `tests`. By default, GitLab waits for all the jobs in one
stage to pass before it starts the next one.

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

Remember `SERVER` in our Makefile? We could change the server name without editing every command that used it. A _CI/CD
variable_ works much the same way. It has a name and a value, and we can use that name in our jobs.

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

In your fork, start with the code from `lesson_4` and work on `feature/checks`. You can find the finished pipeline in
`lesson_5`.

Create `.gitlab-ci.yml` in the project root, next to the Makefile. GitLab reads this file to find out which jobs to run.
We’ll write it in _YAML_. Use spaces for indentation. Remember those tabs we needed in the Makefile? Leave them there :)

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

Push the change and open the new pipeline. Look at the four jobs in `code quality`. They can run _in parallel_ if enough
runners are available. When does `unit tests` start?

Let’s say the first three jobs finish in 20 seconds, but the last one takes a minute. Our tests wait the whole minute.
And if `format` fails because I forgot a space, GitLab skips the tests. Do I really want to push a fix just to find out
if my tests pass?

We’ve saved some work when a check fails, but we have to wait longer for the test results when everything passes.

Here’s another question. We wrote `npm ci` once. How many times did we run it? Open the logs of two jobs and look for
`npm ci`. Each job starts in a fresh container, so if all five jobs run, we install the same dependencies **five
times**. We’ll come back to this in the next lesson.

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

I’ve pushed a few changes to `feature/checks` by now. If I have two job logs open, the branch name is the same in both.
How can I tell which commit each job checked?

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

Now I can throw away that sticky note :) Every time I push to `feature/checks`, GitLab runs the checks for me.

But why should the unit tests wait for the formatting check? And do we really need to install the same dependencies five
times? Let’s fix both problems in the next lesson.
