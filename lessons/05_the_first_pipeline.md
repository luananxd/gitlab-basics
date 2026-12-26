# The first pipeline

Remember the [Makefile from the last lesson](04_automating_deployment_with_make.md)? I can run `make code_quality`
before I push my changes. But what if I forget?

Well, I could put a sticky note on my monitor :) Or I could ask GitLab to run the checks every time I push. Let’s try
the second option.

## Who runs the checks?

Take a look at the [Makefile](../Makefile). Let’s pick one command, `npm run lint:check`. How do we get GitLab to run
it?

- A _job_ is a task. Our first job will install the dependencies and run the linter.
- A _runner_ picks up a job from GitLab, runs its commands and sends the result back to GitLab.
- A _stage_ groups jobs together. By default, jobs in the same stage can run at the same time. The next stage waits for
  the current one to pass.

Put these stages and jobs together and you have a [_pipeline_](https://docs.gitlab.com/ci/pipelines/). How many jobs do
we need for our first pipeline? Just one.

## Run the linter

**On your computer**, open the project folder. We’ll start with the app from lesson 4 and work in a new branch in your
fork. The `lesson_5` branch has the finished pipeline if you want to check your work.

```sh
git switch -c feature/checks lesson_4
```

If you already created `feature/checks` for the exercise, run `git switch feature/checks` instead.

In GitLab, open your fork and go to **Settings > CI/CD**. Expand **Runners**. We’ll use a Linux runner that runs jobs in
Docker containers. On GitLab.com, you can use one of the
[shared runners](https://docs.gitlab.com/ci/quick_start/#ensure-you-have-runners-available). If you run your own, use
the [Docker executor](https://docs.gitlab.com/runner/executors/docker/).

Create a file called `.gitlab-ci.yml` in the project root, next to the Makefile. GitLab reads this file to find out
which jobs to run. We’ll write it in _YAML_. Use spaces for indentation. Remember those tabs we needed in the Makefile?
Leave them there :)

```yaml
stages:
  - lint

linting:
  stage: lint
  image: node:24-alpine
  script:
    - npm ci
    - npm run lint:check
```

`stages` lists the stages in the order we want them to run. We have one stage called `lint`. The job is called
`linting`, and `stage: lint` tells GitLab where it belongs.

What about `image`? The runner starts a fresh container with Node.js 24 and npm. It gets a copy of our code, but the
`node_modules` folder is still on our computer. That’s why the first command in `script` is `npm ci`. It installs the
dependencies from `package-lock.json`. Then we can run the linter.

Let’s push our changes. I’ll use `origin` for my fork. If you’re not sure what yours is called, check `git remote -v`.

```sh
git add .gitlab-ci.yml
git commit -m "Run the linter in GitLab"
git push -u origin feature/checks
```

Open **Build > Pipelines** in your fork. Find your commit, open the pipeline and click **linting**. You’re looking at
the _job log_. Can you find both commands from `script`? If the job passed, congratulations! You’ve just run your first
pipeline.

If the job stays **pending**, check that a runner is online and can pick up jobs without tags. If it **failed**, find
the command that failed in the log. Try it on your computer, fix the problem and push the fix.

## One job at a time

Let’s add four more checks from `make code_quality`. We’ll leave the build and the browser tests for later. For now, I’d
like to see which check failed without opening the log.

Replace the contents of `.gitlab-ci.yml` with this version.

```yaml
default:
  image: node:24-alpine
  before_script:
    - npm ci

stages:
  - lint
  - formatting
  - types
  - dead code
  - tests

linting:
  stage: lint
  script:
    - npm run lint:check

format:
  stage: formatting
  script:
    - npm run format:check

types:
  stage: types
  script:
    - npm run types

dead code:
  stage: dead code
  script:
    - npm run dead-code:check

unit tests:
  stage: tests
  script:
    - npm run test:unit
```

Where did `npm ci` go? Look at `default`. All five jobs use the same image and run `before_script` before their own
`script`. So, how many times will we install the dependencies if all five jobs pass?

```sh
git add .gitlab-ci.yml
git commit -m "Run the code checks one at a time"
git push
```

Open the new pipeline. We put each job in its own stage, so you should see them run in this order.

```text
linting → format → types → dead code → unit tests
```

What happens if `format` fails? GitLab skips the last three jobs. We’ll have to fix the formatting and push again before
we find out if the unit tests pass.

And the answer to my question? **Five times.** Open the logs of two jobs and look for `npm ci` in each one. We wrote the
command once, but each job starts in a fresh container. Keep this pipeline open. We’ll come back to it in the next
lesson.

## When should GitLab create a pipeline?

I use `feature/` branches to work on new features and `release/` branches to prepare a release. Let’s run the checks
only when we push to one of these branches.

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

## Did GitLab check my commit?

We haven’t changed the app, so there’s nothing new to see on ports `8080` and `8081`. Let’s make a small change we can
see in GitLab instead.

GitLab gives us [_predefined variables_](https://docs.gitlab.com/ci/variables/predefined_variables/). We’ve already used
two of them in our rules. One more, `$CI_COMMIT_SHORT_SHA`, gives us the first eight characters of the commit ID.

Add one line to the `linting` job, just before `npm run lint:check`. Here’s what the job should look like now.

```yaml
linting:
  stage: lint
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check
```

```sh
git add .gitlab-ci.yml
git commit -m "Limit pipelines to feature and release pushes and log the commit ID"
git push
git rev-parse --short=8 HEAD
```

Open the latest pipeline for `feature/checks` and click **linting**. Find the line that starts with `Checking`. Does the
ID match the one in your terminal and the one on the pipeline page?

## Conclusion

Now I can throw away that sticky note :) Every time I push to `feature/checks`, GitLab runs the checks for me.

But why should the unit tests wait for the linter? And do we really need to install the same dependencies five times?
Let’s fix both problems in the next lesson.
