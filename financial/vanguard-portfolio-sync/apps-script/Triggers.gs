/**
 * Trigger management for automated portfolio syncing
 */

/**
 * Create time-based triggers for automatic syncing
 * Run this function ONCE to enable daily auto-sync at 2 AM
 */
function createTriggers() {
  // Delete existing triggers first to avoid duplicates
  deleteTriggers();

  try {
    // Create daily trigger at 2 AM
    ScriptApp.newTrigger('syncPortfolioData')
      .timeBased()
      .atHour(2)
      .everyDays(1)
      .inTimezone(Session.getScriptTimeZone())
      .create();

    Logger.log('Daily trigger created successfully at 2:00 AM ' + Session.getScriptTimeZone());

    // Show success message
    const ui = SpreadsheetApp.getUi();
    ui.alert(
      'Daily Auto-Sync Enabled',
      'Your portfolio will automatically sync every day at 2:00 AM (' + Session.getScriptTimeZone() + ').\\n\\n' +
      'You can still manually refresh anytime using the "Refresh Portfolio" menu item.',
      ui.ButtonSet.OK
    );

  } catch (error) {
    Logger.log('Error creating triggers: ' + error.toString());
    throw error;
  }
}

/**
 * Delete all triggers for syncPortfolioData
 * This stops automatic syncing
 */
function deleteTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  let deletedCount = 0;

  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'syncPortfolioData') {
      ScriptApp.deleteTrigger(trigger);
      deletedCount++;
    }
  });

  if (deletedCount > 0) {
    Logger.log('Deleted ' + deletedCount + ' trigger(s)');
  }

  return deletedCount;
}

/**
 * List all triggers for this project
 * Useful for debugging
 */
function listTriggers() {
  const triggers = ScriptApp.getProjectTriggers();

  if (triggers.length === 0) {
    Logger.log('No triggers found');
    return;
  }

  Logger.log('Found ' + triggers.length + ' trigger(s):');

  triggers.forEach(trigger => {
    const eventType = trigger.getEventType();
    const handlerFunction = trigger.getHandlerFunction();
    const triggerId = trigger.getUniqueId();

    Logger.log('- Function: ' + handlerFunction);
    Logger.log('  Event Type: ' + eventType);
    Logger.log('  Trigger ID: ' + triggerId);

    if (eventType === ScriptApp.EventType.CLOCK) {
      // This is a time-based trigger
      Logger.log('  Type: Time-based');
    }
  });
}

/**
 * View current trigger status
 */
function viewTriggerStatus() {
  const triggers = ScriptApp.getProjectTriggers();
  const syncTriggers = triggers.filter(t => t.getHandlerFunction() === 'syncPortfolioData');

  let message;

  if (syncTriggers.length === 0) {
    message = 'Daily auto-sync is currently DISABLED.\\n\\nUse "Enable Daily Auto-Sync" from the menu to turn it on.';
  } else {
    const trigger = syncTriggers[0];
    message = 'Daily auto-sync is ENABLED.\\n\\n' +
      'Schedule: Every day at 2:00 AM\\n' +
      'Timezone: ' + Session.getScriptTimeZone() +
      '\\n\\nUse "Disable Daily Auto-Sync" from the menu to turn it off.';
  }

  const ui = SpreadsheetApp.getUi();
  ui.alert('Trigger Status', message, ui.ButtonSet.OK);

  Logger.log('Trigger status: ' + (syncTriggers.length > 0 ? 'Enabled' : 'Disabled'));
}
