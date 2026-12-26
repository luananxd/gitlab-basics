# Optimizing the pipeline

Remember the [last pipeline](05_the_first_pipeline.md)? Our four code quality checks could run in parallel, but the unit
tests had to wait for all four. And we installed the same dependencies five times.

Can we install the dependencies once and start all five checks together? Let’s try :)

Keep working on `feature/checks` and open `.gitlab-ci.yml`. If you skipped the last lesson, start with the code from
`lesson_5`. You can find the finished version in `lesson_6`.

In GitLab, open **Build > Pipelines** and find your last pipeline. Keep it open in a separate tab. We’ll compare the two
versions in a minute.

## What should we save?

Let’s say the `linting` job has just finished. It installed everything we need. Can the next job use its `node_modules`
folder?

Well, where is that folder? It was in the container we used for `linting`. The next job gets a fresh container. We need
to save the folder before the first job finishes.

GitLab gives us two ways to save files. We’ll use both for different things.

| What do we want to do?                                        | What do we save?                                 | How?                                                               |
| ------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------ |
| Avoid downloading the same packages on the next push          | The packages npm downloaded into `.npm/`         | A [_cache_](https://docs.gitlab.com/ci/caching/)                   |
| Install dependencies once and share them with the five checks | The `node_modules/` folder that `npm ci` created | A [_job artifact_](https://docs.gitlab.com/ci/jobs/job_artifacts/) |

What if the cache is empty? npm downloads the packages it needs. What if we forget to pass `node_modules` to the linter?
It won’t have ESLint to run.

## Install the dependencies once

Let’s give `npm ci` its own job. Keep `workflow` and all five checks. Replace the `default` and `stages` blocks with the
following code. It also adds a new job called `install`.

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

Notice what’s missing from `default`? We removed `before_script`. If we kept it, every job would still run `npm ci`.
Even `install` would run it twice :)

- `--cache .npm` tells npm to keep its cache in the project folder so the runner can save it.
- `--prefer-offline` tells npm to use what it already has and download anything that’s missing.
- `cache.key.files` tells GitLab to use the contents of `package-lock.json` to make the _cache key_. Change the lock
  file and you get a new key.
- `artifacts.paths` tells the runner to upload `node_modules/` when `install` succeeds. We set the artifact’s expiration
  time to one hour.

By default, jobs in later stages download the artifacts from earlier stages. All five checks can now use the same
`node_modules` folder. We’ll use the same Node.js image and CPU architecture for all six jobs because some packages
depend on the system where we installed them. I’ll use `origin` for my fork.

```sh
git add .gitlab-ci.yml
git commit -m "Install dependencies once per pipeline"
git push -u origin feature/checks
```

Open the new pipeline. Look for `npm ci` in the `install` log. Now open `linting`. You should see the runner download
the artifact from `install` before it runs the linter. How many times did we run `npm ci`? Just once.

If `install` fails while uploading the artifact, look for `413 Request Entity Too Large` in the log. The archive may be
bigger than the [artifact size limit](https://docs.gitlab.com/ci/jobs/job_artifacts/#set-the-maximum-artifacts-size) for
your project.

## What do the tests need?

We’ve solved one problem. But the unit tests are still last in line. Do they need anything from `linting`, `format`,
`types` or `dead code`? Nope. All they need is the folder we saved in `install`.

Add `needs: [install]` to two jobs. Leave the other three checks as they are for now.

```yaml
linting:
  stage: code quality
  needs: [install]
  script:
    - echo "Checking $CI_COMMIT_SHORT_SHA"
    - npm run lint:check

unit tests:
  stage: tests
  needs: [install]
  script:
    - npm run test:unit
```

With [`needs`](https://docs.gitlab.com/ci/yaml/#needs), we tell GitLab exactly which jobs to wait for. As soon as
`install` passes, both jobs can start. For `linting`, the timing stays the same. For `unit tests`, we’ve just removed
the wait for all four jobs in `code quality`. By default, a job with `needs` downloads artifacts only from the jobs in
its list.

```sh
git add .gitlab-ci.yml
git commit -m "Let unit tests start as soon as dependencies are ready"
git push
```

Open the pipeline and select **Job dependencies**, then **Show dependencies**. Follow the lines from `install` to
`linting` and `unit tests`. Compare this with the pipeline from lesson 5. Which jobs can still hold up the tests?

If one job is waiting for a runner, check the graph first. The jobs can run _in parallel_, but if your runner can only
run one job at a time, one of them will have to wait.

While you’re here, open the `install` log. Did the runner restore the cache? Even with the same key, another runner may
not have access to the first runner’s cache. The job should still pass.

## Share the settings with `extends`

All five checks can now start as soon as `install` passes. Two of them use `needs`. The other three can start because
`code quality` comes right after `.pre`. Let’s make the dependency clear for all five jobs.

Should we copy `needs: [install]` three more times? We could. But I’d like to write it once. Let’s use a template.

Keep the stages and the `install` job. Replace the five checks below it with this code.

```yaml
.check:
  stage: code quality
  needs: [install]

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

[`extends`](https://docs.gitlab.com/ci/yaml/#extends) lets a job reuse the settings from that template. Look at
`unit tests`. It keeps `needs: [install]` and changes the stage to `tests`. So, will it wait for the four jobs in
`code quality`? It won’t. Here’s what the dependencies look like now.

```text
        ┌── linting
        ├── format
install ├── types
        ├── dead code
        └── unit tests
```

## What if I push again?

This happens to me all the time. I push my changes, spot a typo and push a fix a minute later. Do I still need the first
pipeline to finish?

In **Settings > CI/CD > General pipelines**, check that
[**Auto-cancel redundant pipelines**](https://docs.gitlab.com/ci/pipelines/settings/#auto-cancel-redundant-pipelines) is
on. Add `auto_cancel` to the existing `workflow` block. Keep the rules from the last lesson.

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

All five checks inherit this setting from `.check`. When a new commit starts another pipeline on the same branch, GitLab
can [cancel these jobs](https://docs.gitlab.com/ci/yaml/#interruptible) in the older pipeline. Why didn’t we put this in
`default`? Imagine stopping a deployment halfway through!

```sh
git add .gitlab-ci.yml
git commit -m "Run all checks in parallel and cancel outdated checks"
git push
```

Want to try it? Wait until `install` starts, then push an _empty commit_ to the same branch. This gives us a new commit
ID without changing any files.

```sh
git commit --allow-empty -m "Try automatic cancellation"
git push
```

Open **Build > Pipelines**. The older pipeline should be canceled and the new one should run all five checks. If the
first one had already finished, there was nothing left to cancel. Open **Job dependencies** in the new pipeline. Can you
trace all five checks back to `install`?

## Conclusion

Compare the last pipeline with the one from lesson 5. We added a job and still might finish sooner. Did we? Check how
long each pipeline took. Uploading and downloading `node_modules` takes time too, especially if the folder is big.

Remember our `release/` branches? In the next lesson, we’ll build a Docker image when we push to one of them and save it
in the GitLab Container Registry.
