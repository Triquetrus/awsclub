/**
 * Standalone Google Apps Script to create an UNPUBLISHED recruitment form draft
 * for AWS Student Builder Group at Rajarambapu Institute of Technology (RIT).
 *
 * Run createRitRecruitmentFormDraft() once in https://script.google.com
 * and check Execution Log for the private edit URL.
 * Do NOT expose the edit URL in public site files.
 */
function createRitRecruitmentFormDraft() {
  var FORM_TITLE = 'AWS Student Builder Group at RIT | Recruitment';
  var FORM_DESCRIPTION =
    'Want to learn cloud by building with other students? Sign up below. ' +
    'Beginners are welcome, and no AWS experience is required. ' +
    'The RIT recruitment team will use your answers to review signups and contact you about next steps.';

  // Create unpublished draft (isPublished = false)
  var form = FormApp.create(FORM_TITLE, false);

  form.setTitle(FORM_TITLE);
  form.setDescription(FORM_DESCRIPTION);
  form.setIsQuiz(false);
  form.setCollectEmail(false);
  form.setPublishingSummary(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(false);
  form.setConfirmationMessage(
    'Thanks for signing up! We\u2019ll email you with the next steps.'
  );

  // 1. Full name — required short answer
  form
    .addTextItem()
    .setTitle('Full name')
    .setRequired(true);

  // 2. College email — required short answer with email format validation
  var emailValidation = FormApp.createTextValidation()
    .requireTextIsEmail()
    .setHelpText('Please enter a valid college email address.')
    .build();

  form
    .addTextItem()
    .setTitle('College email')
    .setValidation(emailValidation)
    .setRequired(true);

  // 3. Year and branch — required short answer
  form
    .addTextItem()
    .setTitle('Year and branch')
    .setHelpText('Example: First Year, CSE.')
    .setRequired(true);

  // 4. How familiar are you with cloud computing? — required single choice
  var familiarityItem = form.addMultipleChoiceItem();
  familiarityItem
    .setTitle('How familiar are you with cloud computing?')
    .setChoiceValues([
      'Completely new to it',
      'Know a few basics but haven\u2019t tried it',
      'Tried a tutorial or hands-on lab',
      'Built or deployed a project using cloud services',
    ])
    .setRequired(true);

  // 5. What would you like to help with? — optional checkboxes
  var helpItem = form.addCheckboxItem();
  helpItem
    .setTitle('What would you like to help with?')
    .setChoiceValues([
      'Cloud Projects',
      'Events & Workshops',
      'Design & Publicity',
      'Community & Outreach',
      'Not sure yet',
    ])
    .setRequired(false);

  Logger.log('Created UNPUBLISHED Google Form draft.');
  Logger.log('Private organizer edit URL: ' + form.getEditUrl());
  Logger.log('Publish manually in Google Forms only after reviewing theme and responder settings.');
}
