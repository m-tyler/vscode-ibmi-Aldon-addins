/* eslint-disable @typescript-eslint/naming-convention */
import vscode from 'vscode';
import { Code4i, showCustomInputs } from "./tools";
import { addCustomerActions } from "./commands/customerActions";
import { Action, ConnectionProfile, Profile, ConnectionConfig, CustomVariable, } from '@halcyontech/vscode-ibmi-types';

const custVars: string[] = ['LMI_REL_IDLIBS', 'LMI_REL_IDLIB', 'REL', 'PCR', 'NUMPCR'];
const custVarsSpecial: string[] = ['PROFILENAME'];
const custVarRel: string = 'BASE,BASE30,CVTBASE,DEVBASE,D1CVT,D1DTS,D1SYS,D1WFI,D2CVT,D2DTS,D2SYS,D2WFI,EXITS,RIMS,SYSBASE,TEST';
const custVarPCR = 'PCRXXXXXvv';
const custVarNumPCR = 'XXXXXvv';
let custVarActionCmd = 'CUSTVARVAL \
LMI_REL_IDLIBS(${IDLIBS|List of PDN libraries for PCR. <b>Separate values with semi-colon. |%%LIBSVALUE}) \
LMI_REL_IDLIB(${IDLIB|A PDN library name for PCR |%%IDLIB}) \
REL(${REL|An Aldon application release|%%RELVALUES}) \
PCR(${PCR|Text string of project ID in form of PCRXXXXXvv. <b>Separate values with semi-colon.|%%PCR}) \
NUMPCR(${NUMPCR|PCR number for actions that need only the number in form of XXXXXvv. <b>Separate values with semi-colon.|%%NUMPCR})';

export function initializeWinCoAddins(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand(`WinCo-Addins.addUpdateCustomActions`, async () => {
      const userActions = await addCustomerActions();
      if (userActions && userActions.length > 0) {
        await Code4i.saveActions(userActions);
      }
      else {
        vscode.window.showInformationMessage(vscode.l10n.t('Add/Update of WinCo Custom Actions canceled.'));
      }
    }),
    vscode.commands.registerCommand(`WinCo-Addins.updateAddCustomVariables`, async () => {
      // TODO: require user to connect to a server.
      let config = Code4i.getConfig();
      let chosenProfile = await selectConnectionProfiles(config);
      let custVarUpdated: number = 0;
      if (chosenProfile) {
        let customVariables: CustomVariable[] = chosenProfile.customVariables;
        custVars.forEach(custVar => {
          const foundIndex = customVariables.findIndex(item => item.name === custVar);
          if (foundIndex > -1) {
            switch (custVar) {
              case 'LMI_REL_IDLIBS':
                custVarActionCmd = custVarActionCmd.replace('%%LIBSVALUE', customVariables[foundIndex].value.replace(',', ';'));
                break;
              case 'LMI_REL_IDLIB':
                custVarActionCmd = custVarActionCmd.replace('%%IDLIB', customVariables[foundIndex].value);
                break;
              case 'REL':
                custVarActionCmd = custVarActionCmd.replace('%%RELVALUES', customVariables[foundIndex].value + ',' + custVarRel);
                break;
              case 'PCR':
                custVarActionCmd = custVarActionCmd.replace('%%PCR', customVariables[foundIndex].value || custVarPCR);
                break;
              case 'NUMPCR':
                custVarActionCmd = custVarActionCmd.replace('%%NUMPCR', customVariables[foundIndex].value || custVarNumPCR);
                break;
            }
          }
        });

        // Ask for values. 
        let uri: vscode.Uri = vscode.Uri.parse('file:~/tmp/PromptCustVarValues.txt');
        const action: Action = {
          "name": `Prompt Cust Variable Values for Profile (${chosenProfile.name})`,
          "command": custVarActionCmd,
          "environment": "ile",
          "type": "file",
          "extensions": [
            "GLOBAL"
          ],
          "postDownload": [
            "PromptCustVarValues.txt",
            "tmp/"
          ]
        };
        // vscode.commands.executeCommand(`code-for-ibmi.runAction`, uri, undefined, action);
        let command: string = '';
        command = await showCustomInputs(`Run Command`, action.command, action.name || `Command`);
        if (!command) { return; }

        // run through found custom variables and add them to the command prompt string
        // Look for missing variables
        custVars.forEach(custVar => {
          const foundIndex = customVariables.findIndex(item => item.name === custVar);
          let newLength: number = 0;
          let keyWordIdx: number = command.indexOf((custVar + '('));
          let keyWordValue: string = '';
          if (keyWordIdx > 0) {
            keyWordIdx = keyWordIdx + (custVar + '(').length;
            let keyWordIdxE: number = command.indexOf(')', keyWordIdx) + 1;
            keyWordValue = command.substring(keyWordIdx, keyWordIdxE - 1);
            keyWordValue = keyWordValue.replace(';', ',');
          }
          // variable found amoung user's select connection profile
          if (foundIndex > -1) {
            // variable found, but has no value or a different value.  
            if (!customVariables[foundIndex].value || customVariables[foundIndex].value !== keyWordValue) {
              customVariables[foundIndex].value = keyWordValue;
              // console.log(customVariables[foundIndex]);
              custVarUpdated++;
            }
          } else {
            // push missing custom variables
            newLength = customVariables.push({ name: custVar, value: keyWordValue });
            // console.log(customVariables[(newLength -1)]);
            custVarUpdated++;
          }
        });

        console.log(chosenProfile.customVariables);
        console.log(customVariables);
        // Write variables back to config
        if (custVarUpdated > 0) {
          chosenProfile.customVariables = customVariables;
          assignProfile(chosenProfile, config);
          await Code4i.setConfig(config);
        }
      }
      else {
        vscode.window.showInformationMessage(vscode.l10n.t('Add/Update of WinCo Custom Variable canceled.'));
      }
    }),
  );
}
async function selectConnectionProfiles(config?: ConnectionConfig): Promise<ConnectionProfile | undefined> {
  const storage = Code4i.getStorage();
  if (config && storage) {
    const chosenProfile = await getOrPickAvailableProfile(config.connectionProfiles);
    if (chosenProfile) {
      // vscode.window.showInformationMessage(l10n.t(`Switched to profile "{0}".`, chosenProfile.name));
      return chosenProfile;
    }
  }
  return undefined;
};
function assignProfile(fromProfile: ConnectionProfile, toProfile: ConnectionProfile) {
  toProfile.homeDirectory = fromProfile.homeDirectory;
  toProfile.currentLibrary = fromProfile.currentLibrary;
  toProfile.libraryList = fromProfile.libraryList;
  toProfile.objectFilters = fromProfile.objectFilters;
  toProfile.ifsShortcuts = fromProfile.ifsShortcuts;
  toProfile.customVariables = fromProfile.customVariables;
}
async function getOrPickAvailableProfile(availableProfiles: ConnectionProfile[], profileNode?: Profile): Promise<ConnectionProfile | undefined> {
  if (availableProfiles.length > 0) {
    if (profileNode) {
      return availableProfiles.find(profile => profile.name === profileNode.profile);
    }
    else {
      const items = availableProfiles.map(profile => {
        return {
          label: profile.name,
          profile: profile
        };
      });
      return (await vscode.window.showQuickPick(items))?.profile;
    }
  }
  else {
    vscode.window.showInformationMessage(`No profiles exist for this system.`);
  }
}