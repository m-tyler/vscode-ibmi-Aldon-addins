import vscode from 'vscode';
import { Code4i, showCustomInputs } from "../tools";
import { Action, ConnectionConfig, ActionType, ActionRefresh, ActionEnvironment, } from '@halcyontech/vscode-ibmi-types';
type ActionComparisons = {
  name: string
  different?: boolean
  missing?: boolean
  addMissing?: boolean
  globalAction: Action
};

type ActionUpdateOperationItem = { label: string; picked: true; copy: (from: ActionComparisons, to: ActionComparisons) => void };

export async function addCustomerActions(): Promise<Action[]> {
  // let foundIndex: number = 0;
  let compareResults: ActionComparisons[] = [];
  // getting actions in settings and putting into array
  let userActions = Code4i.loadActions();
  // let userActions = Code4i.loadActions().map((action, index) => ({
  //   ...action,
  //   index,
  // }));
  globalActions.forEach(ga => {
    // Scan over both arrays and find the users actions that are missing or different than stand set.
    // There can be the same action but for different object types, member, stream file, object
    const foundIndex = userActions.findIndex(ua => ua.type === ga.type
      && ua.name.replace(/[^\p{Script=Latin}]/gu, '') === ga.name.replace(/[^\p{Script=Latin}]/gu, '')
    );
    if (!foundIndex || foundIndex === -1) {
      compareResults.push({
        name: ga.name,
        missing: true,
        different: true,
        globalAction: ga
      });
    }
    else {
      // Found match action, are there missing elements?
      let condType = ga.type !== userActions[foundIndex].type;
      let condExtensions = JSON.stringify(ga.extensions) !== JSON.stringify(userActions[foundIndex].extensions);
      let condEnvironment = ga.environment !== userActions[foundIndex].environment;
      let condCommand = ga.command !== userActions[foundIndex].command;
      let condRefresh = ga.refresh !== userActions[foundIndex].refresh;
      let condRunOnProtected = ga.runOnProtected !== userActions[foundIndex].runOnProtected;
      let condoutputToFile = ga.outputToFile !== userActions[foundIndex].outputToFile;
      
      console.log(`condType =>`, condType);
      console.log(`condExtensions =>`, condExtensions);
      console.log(`condEnvironment =>`, condEnvironment);
      console.log(`condCommand =>`, condCommand);
      console.log(`condRefresh =>`, condRefresh);
      console.log(`condRunOnProtected =>`, condRunOnProtected);
      console.log(`condoutputToFile =>`, condoutputToFile);
      
      
      if (ga.command !== userActions[foundIndex].command
        || ga.environment !== userActions[foundIndex].environment
        || ga.type !== userActions[foundIndex].type
        || ga.runOnProtected !== userActions[foundIndex].runOnProtected
        || ga.refresh !== userActions[foundIndex].refresh
        || JSON.stringify(ga.extensions) !== JSON.stringify(userActions[foundIndex].extensions)
      ) {
        compareResults.push({
          name: ga.name,
          different: true,
          globalAction: ga
        });
      }
    }
  }
  );
  // Load actions into a multiple select prompt
  let actionDifferenceItems: ActionUpdateOperationItem[] = [];
  globalActions.forEach(ga => {
    const foundIndex = compareResults.findIndex(cr => cr.globalAction.type === ga.type
      && cr.name.replace(/[^\p{Script=Latin}]/gu, '') === ga.name.replace(/[^\p{Script=Latin}]/gu, '')
    );
    if (foundIndex >= 0) {
      actionDifferenceItems.push(
        {
          label: vscode.l10n.t(compareResults[foundIndex].name + ` : ${compareResults[foundIndex].missing ? `missing` : `difference`}`)
          , picked: true
          , copy: (from, to) => to.globalAction = from.globalAction
        });
    }
  });
  const selectedItems = (await vscode.window.showQuickPick<ActionUpdateOperationItem>(actionDifferenceItems,
    { canPickMany: true, title: vscode.l10n.t(`Select the actions to add or update"`) }))?.map(picked => picked.copy);

  if (selectedItems && selectedItems.length > 0) {
    // 4. Create a new array to store the results of the copy operations
    const updatedConfigArray: Action[] = [...userActions]; // Start with the existing values

    // 5. Iterate through the selected items and execute their copy function
    selectedItems.forEach(async item => {
      // For demonstration, let's assume 'from' and 'to' are derived from the item's label.
      // In a real scenario, you'd likely have these values within your Tt object.
      // const from = item.globalAction;
      // const to = `config_value_${item.name.toLowerCase().replace(' ', '_')}`;

      // Execute the copy function
      // item.copy(from, to);

      // Add the copied item's identifier (or relevant information) to the array
      // updatedConfigArray.push(to);
    });
    
    return userActions;
  } else {
    return [];
  }
};

async function promptForActions(actionDifferenceItems: ActionUpdateOperationItem[]) {
  interface Action {
    name: string;
    command: string;
    type?: ActionType;
    environment: ActionEnvironment;
    extensions?: string[];
    deployFirst?: boolean;
    postDownload?: string[];
    refresh?: ActionRefresh;
    runOnProtected?: boolean;
  }
  // Action difference
  // Missing action in user from global
  // Found action but missing a global keyword
  // Found action but values different

}
async function duplicateAction() {
  const actions = Code4i.loadActions();

  const action = (await vscode.window.showQuickPick(
    actions.map((action, index) => ({
      label: `${action.name} (${action.type}: ${action.extensions?.join(`, `)})`,
      value: index,
      action
    })).sort((a, b) => a.label.localeCompare(b.label)),
    {
      placeHolder: vscode.l10n.t(`Select an action to duplicate`)
    }
  ))?.action;

  if (action) {
    //Duplicate the selected action
    // workAction(-1, { ...action });
  } else {
    // showMainMenu();
  }
}

// const globalActions: GlobalActions[] = [
const globalActions: Action[] = [
  {
    "type": "member",
    "extensions": [
      "CLLE"
    ],
    "environment": "ile",
    "name": "Sample Command for Testing ",
    "command": "SAMPLE TEXT('This should be the only action shown.')",
    "refresh": "no",
    "runOnProtected": false
  },
  {
    "type": "member",
    "extensions": [
      "SQL",
      "DSPF",
      "PRTF",
      "RPGLE",
      "SQLRPGLE",
      "CLLE",
      "CLP",
      "PF",
      "LF",
      "CMD"
    ],
    "environment": "ile",
    "name": "WBUILD:",
    "command": "?WBUILD OBJ(&OPENLIB/&OPENMBR) SRCFILE(&OPENLIB/&OPENSPF) SRCMBR(&OPENMBR) DBGVIEW(*SOURCE) OPTION(*EVENTF) USECMS(*NO)",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "WBUILD: (CMS)",
    "command": "WBUILD OBJ(&OPENLIB/&OPENMBR) SRCFILE(&OPENLIB/&OPENSPF) SRCMBR(&OPENMBR) DBGVIEW(*SOURCE) OPTION(*EVENTF) USECMS(*YES)",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "SQL",
      "DSPF",
      "PRTF",
      "RPGLE",
      "SQLRPGLE",
      "CLLE",
      "CLP",
      "PF",
      "LF",
      "CMD"
    ],
    "environment": "ile",
    "name": "WBUILD: - Prompt💬",
    "command": "WBUILD OBJ(${OBJL|Object Libray|&OPENLIB}/${OBJN|Object Name|&OPENMBR}) SRCFILE(&OPENLIB/&OPENSPF) SRCMBR(&OPENMBR) DBGVIEW(*SOURCE) OPTION(*EVENTF) USECMS(${USECMS|Create using CMS product|*NO,*YES})",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: 🔼Check In :",
    "command": "ACMSPROMOT OBJ((&OPENSPF (&OPENMBR))) IDLIB(&LMI_REL_IDLIB) ENV(DVP) COMMENT('') FAILURE(*STOP)",
    "refresh": "browser",
    "runOnProtected": false
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: 🔽Check Out : - Prompt 💬",
    "command": "ACMSCHKOUT OBJ((${SPF|Check out source file|&OPENSPF} (${MBR|Check out member|&OPENMBR}))) IDLIB(${IDLIB|Identifying Relase LIbrary|&LMI_REL_IDLIBS,}) PROJECT(${PCR|Pcr Project|&PCR}) DVP(${DVPR|Check out developer|&CURLIB}) SBMJOB(*IFONLINE) REPLACE(${REPLACE|Replace existing source/object(*NO or *YES)|*NO,*YES}) EMGCHK(${EMGCHK|Emergency checkout(*NO or *YES)|*NO,*YES})",
    "refresh": "filter",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: 🔽Check Out : Project - Prompt 💬",
    "command": "ACMSCHKOUT OBJ(((${OBJ|Objects to be checked out|*PROJECT}))) IDLIB(${IDLIB|Identifying Relase LIbrary|&LMI_REL_IDLIBS,}) PROJECT(${PCR|Pcr Project|&PCR}) DVP(${DVPR|Check out developer|&CURLIB}) SBMJOB(*IFONLINE) REPLACE(${REPLACE|Replace existing source/object(*NO or *YES)|*NO,*YES}) EMGCHK(${EMGCHK|Emergency checkout(*NO or *YES)|*NO,*YES})",
    "refresh": "browser",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: 🔼Check In : - Prompt💬",
    "command": "ACMSPROMOT OBJ((${SRCF|Source file|&OPENSPF} (${SRCM|Source member|&OPENMBR}))) IDLIB(${IDLIB|Identifying Library|&LMI_REL_IDLIBS}) PROJECT(${PCR|Pcr Project|&PCR}) ENV(${ENV|From Environment|DVP,ITG,QUA,PDN}) COMMENT(${CMT|Comment|''}) FAILURE(${FAILURE|Stop on failure(*STOP or *CONT)|*STOP,*CONT}) LEAVERES(${LEAVRRES|Leave resident|*NONE,*DEP,*ALL})",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: ⏫Push to (Q) environment - Prompt💬",
    "command": "ACMSPROMOT OBJ((${SRCF|Source file|&OPENSPF} (${SRCM|Source member|&OPENMBR}))) IDLIB(${IDLIB|Identifying Library|&LMI_REL_IDLIBS}) PROJECT(${PCR|Pcr Project|&PCR}) ENV(${ENV|From Environment|ITG,DVP,QUA,PDN}) COMMENT(${CMT|Comment|''}) FAILURE(${FAILURE|Stop on failure(*STOP or *CONT)|*STOP,*CONT}) ",
    "refresh": "browser",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: ⏺️ Create : Object - Prompt 💬",
    "command": "ACMSCREATE OBJ((&OPENSPF (${MBR|Check out member|&OPENMBR}))) IDLIB(${IDLIB|Identifying Relase LIbrary|&LMI_REL_IDLIBS,}) PROJECT(${PCR|Pcr Project|&PCR}) ENV(${ENV|From Environment|DVP,ITG,QUA,PDN}) SBMJOB(${SBMJOB|Submit Create action|*NO,*YES}) FAILURE(${FAILURE|Stop on failure(*STOP or *CONT)|*STOP,*CONT})",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: 🔼Check In : Project - Prompt💬",
    "command": "ACMSPROMOT OBJ((*PROJECT)) IDLIB(${IDLIB|Identifying Library|&LMI_REL_IDLIBS}) PROJECT(${PCR|Pcr Project|&PCR}) ENV(${ENV|From Environment|DVP,ITG,QUA,PDN}) COMMENT(${CMT|Comment|''}) FAILURE(${FAILURE|Stop on failure(*STOP or *CONT)|*STOP,*CONT}) LEAVERES(${LEAVRRES|Leave resident|*NONE,*DEP,*ALL})",
    "refresh": "filter",
    "runOnProtected": true
  },
  {
    "type": "object",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: 🔼Check In : Project - Prompt💬",
    "command": "ACMSPROMOT OBJ((*PROJECT)) IDLIB(${IDLIB|Identifying Library|&LMI_REL_IDLIBS,*NONE}) PROJECT(${PCR|Pcr Project|&PCR}) ENV(${ENV|From Environment|DVP,ITG,QUA,PDN}) COMMENT(${CMT|Comment|''}) FAILURE(${FAILURE|Stop on failure(*STOP or *CONT)|*STOP,*CONT}) LEAVERES(${LEAVRRES|Leave resident|*NONE,*DEP,*ALL}) REL(${REL|For multiple releases use *PROJECT|*IDLIB,*PROJECT,*USERDFT})",
    "refresh": "filter",
    "runOnProtected": true
  },
  {
    "type": "object",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: ⏺️ Create : Project - Prompt 💬",
    "command": "ACMSCREATE OBJ(${PROJECT|Create objects for project|*PROJECT})  IDLIB(${IDLIB|Identifying Relase LIbrary|&LMI_REL_IDLIBS,*NONE}) PROJECT(${PCR|Pcr Project|&PCR}) ENV(${ENV|From Environment|DVP,ITG,QUA,PDN}) SBMJOB(${SBMJOB|Submit Create action|*NO,*YES}) FAILURE(${FAILURE|Stop on failure(*STOP or *CONT)|*STOP,*CONT}) \nREL(${REL|For multiple releases use *PROJECT|*IDLIB,*PROJECT,*USERDFT})",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS: ❌ CANCEL Check out - Prompt💬",
    "command": "ACMSDLTOBJ REL(${GRP|Product Group|WAREMART,WINCO}/${APP|Application|GENERAL,DATATECH,CONVERSION,DEVELOP,SYSTEM,TEST }/${REL|Application Release|&REL,BASE,BASE30,CVTBASE,DEVBASE,D1CVT,D1DTS,D1SYS,D1WFI,D2CVT,D2DTS,D2SYS,D2WFI,EXITS,RIMS,SYSBASE,TEST}) OBJNAME(&OPENMBR) OBJTYPE(&OPENSPF) ENV(${DVP|Delete from Environment|DVP,ITG,QUA})   ",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚀ACMS:✅➕ Add Object - Prompt💬",
    "command": "ACMSADDOBJ OBJNAME(${OBJ|Object Name|&OPENMBR}) OBJTYPE(${OBJTYPE|Object Type|,*PGM,*FILE,*SRCMBR,*FUNCTN,*PROC,*TABLE,*VIEW,*INDEX,*ALIAS,*VAR,*SEQUENC,*TRIGGER,*TYPE,*CMD, *MODULE,*SRVPGM}) OBJATTR(${OBJATR|Object Attribute|&EXT}) OBJEXTA(${EXTATR|Extended Attributes|,ILE,BND,SQL,EXT,OPM}) OBJTEXT('${OBJTXT|Object Text|}') IDLIB(${IBLIB|Identifying Library|&LMI_REL_IDLIBS,*NONE}) SRCFNAME(${SRCPF|Source file|&OPENSPF,*NONE}) SRCMNAME(${SRCM|Object Name|&OPENMBR,*OBJNAME}) REQEXIST(${REQEXIST|Require existence|*NO,*YES}) DVP(${DVPR|Developer|&USERNAME,*USERDFT}) PROJECT(${PRJ|Project (PCR#####VV,*NONE,*USRDFT)|&PCR}) SOURCEOPT(${SRCOPT|Source based object|*YES, *NO, *PSEUDO}) FUNCNAME(${SQLFNC|SQL Function (name,*OBJNAME)|}) PROCNAME(${SQLPRC|SQL Procedure (name,*OBJNAME)|})",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "object",
    "extensions": [
      "PF"
    ],
    "environment": "ile",
    "name": "Copy data ",
    "command": "cpyf fromfile(${FL|From File Library|&LIBRARY}/${FM|From File|&NAME}) tofile(${TL|To File Library|&USERNAME,*LIBL}/${TOFILE|To file|&NAME}) MBROPT(${MBROPT|Member option(*REPLACE, *ADD)|*REPLACE}) FROMRCD(1) FMTOPT(${FMTOPT|Format option (*MAP, *DROP, *NOCHK)|*MAP *DROP}) ERRLVL(${ERRLVL|Error level (Number, *NOMAX)|0})",
    "deployFirst": false
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "TAA: MOVM - Prompt💬",
    "command": "MOVM FROMFILE(${FL|From library|&OPENLIB}/${FF|From source file|&OPENSPF})  TOFILE(${TL|To library|&OPENLIB}/${TF|To source file|&OPENSPF}) FROMMBR(&OPENMBR) TOMBR(${TM|To Member name|*FROMMBR,&OPENMBR}) REPLACE(${RPLC|Replace existing TOMBR|*NO,*YES})  ALWLONGTO(${ALWLNG|Allow longer to source files|*YES,*NO})"
  },
  {
    "type": "member",
    "extensions": [
      "SQLRPGLE"
    ],
    "environment": "ile",
    "name": "Create SQL ILE RPG `MODULE` (CRTSQLRPGI)",
    "command": "?CRTSQLRPGI OBJ(&OPENLIB/&OPENMBR) SRCFILE(&OPENLIB/&OPENSPF) OBJTYPE(*MODULE) CLOSQLCSR(*ENDMOD) OPTION(*EVENTF) DBGVIEW(*SOURCE)  "
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "W: ADD Mod Mark",
    "command": "WADDMODMRK SRCFILE(${SRCL|LIbrary|&OPENLIB}/${SRCPF|Source file|&OPENSPF}) MBR(${MBR|Member|&OPENMBR}) PCR(${PCR|PCR Number|&NUMPCR}) DESC(${DESC|Description|*PCR,*ALDON,})"
  },
  {
    "type": "member",
    "extensions": [
      "RPGLE",
      "RPG"
    ],
    "environment": "ile",
    "name": "🪀JCRCMDS: Extract PRTF from O-SPECS",
    "command": "SBMJOB CMD(PGMT#2/JCRPRTF RPGMBR(&OPENMBR) RPGSRCFIL(&OPENLIB/&OPENSPF) PRTFMBR(&OPENMBRPR) PRTFSRCFIL(&OPENLIB/QDDSSRC) ) JOB(JCRPRTF) ",
    "refresh": "no",
    "runOnProtected": true
  }, {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "ADD member to DVP",
    "command": "ADDPFM FILE(&CURLIB/${SRCF|Source file (10)|}) MBR(${MBR|Member name (10)|}) TEXT(${TXT|Member text|}) SRCTYPE(${TYPE|Member type|})      "
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚚 SNDNETF to production",
    "command": "?SNDNETF FILE(&OPENLIB/&OPENSPF) TOUSRID((&USERNAME BOISE01)) MBR(&OPENMBR)",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "object",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚚 SAVRSTOBJ TO BOISE01",
    "command": "?SAVRSTOBJ OBJ(&NAME) LIB(&LIBRARY) OBJTYPE(*&TYPE) RMTLOCNAME(BOISE01)",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "RPGLE",
      "RPG",
      "SQLRPGLE"
    ],
    "environment": "ile",
    "name": "🚧 ⏺️ CREATE SP OBJECT",
    "command": "? call PARM(&OPENLIB) PGM(&OPENMBRspu)",
    "refresh": "no",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "SQL"
    ],
    "environment": "ile",
    "name": "🛠🧱✅Create SQL Object",
    "command": "RUNSQLSTM SRCFILE(&OPENLIB/&OPENSPF) SRCMBR(&OPENMBR) COMMIT(*NONE) MARGINS(*SRCFILE)",
    "refresh": "no",
    "runOnProtected": false
  },
  {
    "type": "member",
    "extensions": [
      "GLOBAL"
    ],
    "environment": "ile",
    "name": "🚸HAWKEYE: Print RPG Report spacing",
    "command": "?PRTRPGPRT SRCFILE(&OPENLIB/&OPENSPF) SRCMBR(&OPENMBR) SUMMARY(*NO) OUTPUT(*PRINT) PRTFILE(qsysprt)",
    "runOnProtected": true
  },
  {
    "type": "member",
    "extensions": [
      "SQL"
    ],
    "environment": "ile",
    "name": "Start Journalling ",
    "command": "STRJRNPF FILE(&OPENLIB/&OPENMBR) JRN(&OPENLIB/TSTJRN) IMAGES(*BOTH) OMTJRNE(*OPNCLO)",
    "refresh": "no",
    "runOnProtected": false
  },
];
