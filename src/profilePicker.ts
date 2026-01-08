import { window, commands, ExtensionContext } from 'vscode';

export function profilePicker(profiles: string[]) {
		const options: { [key: string]: (profiles: string[]) => Promise<void> } = {
			showQuickPick
		};
		const quickPick = window.createQuickPick();
		quickPick.items = Object.keys(options).map(label => ({ label }));
		quickPick.onDidChangeSelection(selection => {
			if (selection[0]) {
				options[selection[0].label](profiles)
					.catch(console.error);
			}
		});
		quickPick.onDidHide(() => quickPick.dispose());
		quickPick.show();
}

export async function showQuickPick(profiles: string[]) {
	let i = 0;
	const result = await window.showQuickPick(profiles
			, { 
        onDidSelectItem: item => window.showInformationMessage(`Focus ${++i}: ${item}`)
				}
			);
      window.showInformationMessage(`Got: ${result}`);
}
