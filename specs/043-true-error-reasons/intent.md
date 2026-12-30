# 043 True error reasons: intent

**Kind:** improvement

- [ ] Approved by the user

## Motivation

When something goes wrong on the MPC, the assistant can name the wrong reason: that a track does not exist although it is there, or only that
saving failed and I should ask again, although the drive is full. I then look for the mistake in the wrong place.

## Expectations

- **E1** If reading, writing or taking back does not work, the assistant tells me the true reason: a track that is there is never called
  missing, and a full drive is called a full drive.
- **E2** If the MPC gives no reason, the assistant says so and does not guess one.
- **E3** I always learn whether anything in my song was changed. If the assistant cannot know, it says so and tells me where to look.
- **E4** It only advises me to ask again if that can help.

## Not included

- Making the errors of the MPC itself disappear.
- Why the MPC does not answer at all (cable, Wi-Fi, script): that is [044](../044-ping-diagnosis/intent.md).
- A list of all tracks in the quick look at the MPC: that is
  [058](../058-all-tracks-at-a-glance/intent.md).

## Effort

Small to medium: changes in the script on the MPC and in the tool, and a short test there. Best before 045 and 049, which write through the same script; 048 is
already being built.
