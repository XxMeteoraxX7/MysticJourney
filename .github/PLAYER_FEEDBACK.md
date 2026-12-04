# Managing player feedback

Players can submit a [review](https://xxmeteoraxx7.github.io/MysticJourney/#reviews), [change request or bug report](https://xxmeteoraxx7.github.io/MysticJourney/#feedback) directly from the guide. A public entry includes a display name (or Anonymous), the comment, its category, its ID, and the posting time. The name is supplied by the visitor.

The live boards read the feedback service. GitHub Actions checks the public export at :17 and :47 each hour (UTC) and commits changes to the [player-feedback branch](https://github.com/XxMeteoraxX7/MysticJourney/tree/player-feedback). GitHub may delay a scheduled run. The branch has the 50 newest entries per board under `latest/` and the full visible history grouped by month under `archive/`. It is separate from the guide's Pages deployment branch. Unchanged public feedback produces no commit.

## Reply to a player

In the feedback service's owner data view, open `feedback_contacts` and match `comment_id` to the public entry's `id`. Use the email address or Discord handle the player chose to supply. The public archive reads only the public export. Keep contact details in your reply channel.

## Hide a comment

Add the entry's public UUID to the `ids` array in [data/feedback-hidden.json](../data/feedback-hidden.json) on `main`. Keep existing IDs. The next archive synchronization applies these IDs to the live service and updates the archive's current files. To apply a change sooner, open **Actions → Archive public player feedback → Run workflow** on `main`. Hiding is persistent in the service. Keep the ID on the list. Earlier Git commits and third-party copies may retain text that was previously public.

## Check archive health

Look at the latest **Archive public player feedback** workflow run. It reports the number of public entries processed. The runner uses GitHub's per-run repository token with `contents: write`. The archive is updated only after the entire export validates. A failed run leaves the prior snapshot available. After restoring service or resolving a branch rule, run the workflow again. If GitHub disables scheduling after prolonged repository inactivity, re-enable the workflow in Actions.
