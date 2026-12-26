# Optimizing the pipeline

Remember the [last pipeline](05_the_first_pipeline.md)? Four checks could run in parallel, but the unit tests had to
wait for all four. And we installed the same dependencies five times.

Can we install them once and start all five checks together? Let’s try :)

Open `.gitlab-ci.yml` on `feature/checks`. If you skipped the last lesson, start with the code from `lesson_5`. You can
find the finished version in `lesson_6`.

In GitLab, open **Build > Pipelines**. Keep the last pipeline open in a separate tab. We’ll compare it with the new one
later.

## What should we save?

The `linting` job runs `npm ci`. So why do we run it again in `unit tests`?

Each job runs in its own container. The tests can’t see the `node_modules` folder in the linter’s container. Let’s
install the dependencies in a separate job and share that folder with all five checks.

And what about the next push? Do we need to download the same packages again? We can save those too :)

| What do we save?           | Where?                                                             | Who uses it?                     |
| -------------------------- | ------------------------------------------------------------------ | -------------------------------- |
| The packages npm downloads | A [_cache_](https://docs.gitlab.com/ci/caching/) for `.npm/`       | npm on the next run              |
| The `node_modules/` folder | A [_job artifact_](https://docs.gitlab.com/ci/jobs/job_artifacts/) | All five checks in this pipeline |

If the cache is empty, npm can download the packages again. The checks need the artifact because they won’t run `npm ci`
anymore.

## Install the dependencies once

Keep `workflow` and all five checks. Replace `default` and `stages` with the code below. It also adds a new job called
`install`.

```yaml
default:
  image: node:24-alpine

stages:
  - .pre
  - code quality
  - tests

install:
  stage: .pre
  script:
    - npm ci --cache .npm --prefer-offline
  cache:
    key:
      files:
        - package-lock.json
    paths:
      - .npm/
  artifacts:
    paths:
      - node_modules/
    expire_in: 1 hour
```

We put `install` in `.pre`, a built-in stage that runs before `code quality`.

We removed `before_script` from `default`. Why? It runs before every job’s script. If we leave it there, even `install`
runs `npm ci` twice :)

Let’s look at the new job.

- `--cache .npm` puts the npm cache in the project folder. This way, the runner can save it.
- `--prefer-offline` tells npm to use the packages in the cache and download any missing ones.
- We list `package-lock.json` under `cache.key.files`. GitLab uses its contents to create a _cache key_. If the file
  changes, we get a new key.
- `artifacts.paths` lists the files and folders to upload. Here we save `node_modules/` and set `expire_in` to one hour.

By default, jobs in later stages download the artifacts from earlier stages. So each check gets a copy of
`node_modules/`.

Some packages depend on the operating system and CPU. Use the same Node.js image and CPU architecture for all six jobs.

Push the change to `feature/checks` and open the new pipeline. Look for `npm ci` in the `install` log. Now open the
`linting` log. Can you see where the runner downloads the artifact from `install`?

If you see `413 Request Entity Too Large` in the `install` log, the archive may be too big. Check your project’s
[artifact size limit](https://docs.gitlab.com/ci/jobs/job_artifacts/#set-the-maximum-artifacts-size).

## What do the tests need?

We now run `npm ci` just once. But the unit tests still wait for `linting`, `format`, `types` and `dead code`. Do they
use anything from those jobs? Nope. They only need `node_modules/` from `install`.

Add a `needs` block to `linting` and `unit tests`. Leave the other three checks as they are for now.

```yaml
linting:
  stage: code quality
  needs:
    - job: install
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check

unit tests:
  stage: tests
  needs:
    - job: install
  script:
    - npm run test:unit
```

[`needs`](https://docs.gitlab.com/ci/yaml/#needs) tells GitLab which jobs to wait for. Both jobs list only `install`. By
default, they download artifacts only from the jobs on that list.

The `linting` job could already start right after `install`. Now `unit tests` can start at the same time.

Push your changes and open the new pipeline. Select **Job dependencies**, then **Show dependencies**. Follow the lines
from `install` to `linting` and `unit tests`. Compare the graph with the one from lesson 5. Do the unit tests still have
to wait for the linter?

Both jobs can run _in parallel_. If one still has to wait, check how many jobs your runner can run at once.

Now open the `install` log. Did the runner find the cache? If a different runner picked up the job, it may not have
access to the same cache. That’s OK. npm can download the packages again.

## Share the settings with `extends`

All five checks can now start right after `install`. Two use `needs`. The other three run in `code quality`, the first
stage after `.pre`.

Let’s give all five jobs the same `needs` block. Do we have to copy it three more times? Nope :) We can use a template.

Keep the stages and the `install` job. Replace the five checks below it with this code.

```yaml
.check:
  stage: code quality
  needs:
    - job: install

linting:
  extends: .check
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check

format:
  extends: .check
  script:
    - npm run format:check

types:
  extends: .check
  script:
    - npm run types

dead code:
  extends: .check
  script:
    - npm run dead-code:check

unit tests:
  extends: .check
  stage: tests
  script:
    - npm run test:unit
```

See the dot in `.check`? It makes this a _hidden job_. GitLab won’t run it. We’ll use it as a template.

With [`extends`](https://docs.gitlab.com/ci/yaml/#extends), each check gets the settings from `.check`. Look at
`unit tests`. It uses the same `needs` block as the other checks, but sets its own stage, `tests`.

Which job do all five checks wait for? Just `install`.

```text
        ┌── linting
        ├── format
install ├── types
        ├── dead code
        └── unit tests
```

## Cancel an old pipeline

A pipeline is running on `feature/checks`. Someone pushes a new commit to the same branch. Now we have two pipelines.

Do we need both? If we only want the results for the latest commit, we can ask GitLab to cancel the first pipeline.

Open **Settings > CI/CD > General pipelines**. Make sure
[**Auto-cancel redundant pipelines**](https://docs.gitlab.com/ci/pipelines/settings/#auto-cancel-redundant-pipelines) is
on. Add `auto_cancel` to `workflow` and keep the rules from the last lesson.

```yaml
workflow:
  auto_cancel:
    on_new_commit: interruptible
  rules:
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH =~ /^feature\/.+$/'
    - if: '$CI_PIPELINE_SOURCE == "push" && $CI_COMMIT_BRANCH =~ /^release\/.+$/'
    - when: never
```

Which jobs can we safely stop? Add this line to both `install` and `.check`, at the same level as `stage`.

```yaml
interruptible: true
```

All five checks get this setting from `.check`. GitLab can now
[cancel the jobs](https://docs.gitlab.com/ci/yaml/#interruptible) in the first pipeline when the second one starts.

Why leave this out of `default`? We can safely stop a test. But if we stop a deployment right after we remove the old
container, the app goes offline.

Let’s test the new setting. Push the changes to `feature/checks`. When `install` starts, push another commit to the same
branch. An empty commit will do :)

Open **Build > Pipelines**. The first pipeline should be canceled. If it finished before the second one started, there
was nothing left to cancel.

Open **Job dependencies** in the new pipeline. Do you see all five checks connected to `install`?

## Conclusion

We added a job. Did the pipeline get faster? Compare the run times of the new pipeline and the one from lesson 5.

We now install the dependencies once. All five checks can run in parallel. But sharing `node_modules/` takes time too.
The runner uploads it once and each check downloads a copy.

Remember our `release/` branches? In the next lesson, we’ll build a Docker image when we push to one of them and save it
in the GitLab Container Registry.
