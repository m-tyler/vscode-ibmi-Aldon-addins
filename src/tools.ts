import vscode from 'vscode';
import { Action, CommandResult, RemoteCommand, ConnectionConfig } from '@halcyontech/vscode-ibmi-types';
import { CustomUI } from '@halcyontech/vscode-ibmi-types/webviews/CustomUI';
import { ExtensionContext } from 'vscode';
import { loadBase, getBase } from './base';

export namespace Code4i {
  export async function initialize(context: ExtensionContext) {
    loadBase(context);
  }

  export function getInstance() {
    return getBase()!.instance;
  }
  export function getConnection() {
    return getInstance().getConnection();
  }
  export function getConfig() {
    return getInstance().getConnection().getConfig();
  }
  export function getContent() {
    return getInstance().getConnection().getContent();
  }
  export function getStorage() {
    return getInstance().getStorage();
  }
  export function customUI() {
    return getBase()?.customUI();
  }

  export function getTempLibrary(): string {
    return getConfig().tempLibrary;
  }
  // export async function getTable(library: string, name: string): Promise<Tools.DB2Row[]> {
  //   return getContent().getTable(library, name, name, true);
  // }
  // export async function runSQL(sqlStatement: string): Promise<Tools.DB2Row[]> {
  //   return getContent().ibmi.runSQL(sqlStatement);
  // }
  // export async function runCommand(command: RemoteCommand): Promise<CommandResult> {
  //   return await getConnection().runCommand(command);
  // }
  export function setConfig(newConfig: ConnectionConfig) {
    const base = getBase()!;
    return base.instance.setConfig(newConfig);
  }
  export function loadActions(): Action[] {
    let a = vscode.workspace.getConfiguration('code-for-ibmi').get<any>('actions')||[];
    return a;
  }
  export async function saveActions(actions: Action[]): Promise<void> {
    // const myConfig = vscode.workspace.getConfiguration('vscode-ibmi-splfbrowser');
    // myConfig.update('vscode-ibmi-splfbrowser', mySpooledFileConfig, vscode.ConfigurationTarget.Global)
    vscode.workspace.getConfiguration('code-for-ibmi').update('actions',actions,vscode.ConfigurationTarget.Global );
    // return IBMi.connectionManager.set(`actions`, actions) || [];
  }
  // export function makeid(length?: number) {
  //   return getBase()!.tools.makeid(length);
  // }

}

export const IBMI_OBJECT_NAME = /^([\w$#@][\w\d$#@_.]{0,9})$/i;

// export function getQSYSObjectPath(library: string, name: string, type: string, member?: string, iasp?: string) {
//   return `${iasp ? `/${iasp.toUpperCase()}` : ''}/QSYS.LIB/${library.toUpperCase()}.LIB/${name.toUpperCase()}.${type.toUpperCase()}${member ? `/${member.toUpperCase()}.MBR` : ''}`;
// }

// export function sanitizeSearchTerm(searchTerm: string): string {
//   return searchTerm.replace(/\\/g, `\\\\`).replace(/"/g, `\\"`);
// }

// export function nthIndex(aString: string, pattern: string, n: number) {
//   let index = -1;
//   while (n-- && index++ < aString.length) {
//     index = aString.indexOf(pattern, index);
//     if (index < 0) { break; }
//   }
//   return index;
// }
/**
 * @param  name action's name
 * @param command action's command string
 * @return the new command
 */
export async function showCustomInputs(name: string, command: string, title?: string): Promise<string> {
  const components = [];
  let loop = true;

  let end = 0;
  while (loop) {
    const idx = command.indexOf(`\${`, end);

    if (idx >= 0) {
      const start = idx;
      end = command.indexOf(`}`, start);

      if (end >= 0) {
        let currentInput = command.substring(start + 2, end);

        const [name, label, initialValue] = currentInput.split(`|`);
        components.push({
          name,
          label,
          initialValue: initialValue || ``,
          start,
          end: end + 1
        });
      } else {
        loop = false;
      }
    } else {
      loop = false;
    }
  }

  if (components.length) {
    // const commandUI = new CustomUI();
    const commandUI: CustomUI = Code4i.customUI()!;

    if (title) {
      commandUI.addHeading(title, 2);
    }

    for (const component of components) {
      if (component.initialValue.includes(`,`)) {
        //Select box
        commandUI.addSelect(component.name, component.label, component.initialValue.split(`,`).map((value, index) => (
          {
            selected: index === 0,
            value,
            description: value,
            text: `Select ${value}`,
          }
        )));
      } else {
        //Input box
        commandUI.addInput(component.name, component.label, '', { default: component.initialValue });
      }
    }

    commandUI.addButtons({ id: `execute`, label: `Execute` }, { id: `cancel`, label: `Cancel` });

    const page = await commandUI.loadPage<any>(name);
    if (page) {
      page.panel.dispose();
      if (page.data && page.data.buttons !== `cancel`) {
        const dataEntries = Object.entries(page.data);
        for (const component of components.reverse()) {
          const value = dataEntries.find(([key]) => key === component.name)?.[1];
          command = command.substring(0, component.start) + value + command.substring(component.end);
        }
      } else {
        command = '';
      }
    }
  }

  return command;
}