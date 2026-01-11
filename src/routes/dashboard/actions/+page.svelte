<script lang="ts">
	import { enhance } from '$app/forms';
	
	let { data } = $props();
	
	let showResolved = $state(false);
	let actionModalFamily = $state<{ id: number; name: string } | null>(null);
	let actionNotes = $state('');
	
	function formatDate(date: Date | null): string {
		if (!date) return '';
		const d = new Date(date);
		return d.toLocaleString('en-US', { 
			month: 'short', 
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}
</script>

<div class="max-w-4xl mx-auto p-4">
	<!-- Header -->
	<div class="mb-6">
		<a href="/dashboard" class="text-blue-400 hover:text-blue-300 text-sm mb-2 inline-block">
			← Back to Dashboard
		</a>
		<h1 class="text-2xl font-bold text-gray-100">Action Items</h1>
		<p class="text-gray-400 text-sm">Starred families that need follow-up</p>
	</div>

	<!-- Action Needed Section -->
	<section class="mb-8">
		<h2 class="text-lg font-semibold text-gray-300 mb-3">
			Action Needed ({data.actionNeeded.length})
		</h2>
		{#if data.actionNeeded.length === 0}
			<p class="text-gray-400 text-sm bg-gray-800 p-4 rounded-lg border border-gray-700">
				No action items. Star a family during interviews to add them here.
			</p>
		{:else}
			<div class="space-y-3">
				{#each data.actionNeeded as family (family.id)}
					<div class="bg-gray-800 rounded-lg border border-gray-700 p-4">
						<div class="flex items-start justify-between gap-4">
							<div class="flex-1">
								<div class="flex items-center gap-2 mb-1">
									<span class="text-lg">⭐</span>
									<h3 class="font-medium text-gray-100">{family.name}</h3>
								</div>
								<p class="text-sm text-gray-400 mb-2">
									Companionship: {family.companionshipName}
								</p>
								{#if family.notes}
									<p class="text-sm text-gray-300 bg-gray-700 p-2 rounded">{family.notes}</p>
								{/if}
							</div>
							<button
								onclick={() => { actionModalFamily = { id: family.id, name: family.name }; actionNotes = ''; }}
								class="px-4 py-2 text-sm bg-green-700 text-green-100 rounded-md hover:bg-green-600"
							>
								Mark Done
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Resolved Section -->
	<section>
		<button
			onclick={() => showResolved = !showResolved}
			class="flex items-center gap-2 text-gray-400 hover:text-gray-200 mb-3"
		>
			<span class="text-sm">{showResolved ? '▼' : '▶'}</span>
			<h2 class="text-lg font-semibold text-gray-300">
				Resolved ({data.resolved.length})
			</h2>
		</button>
		{#if showResolved && data.resolved.length > 0}
			<div class="space-y-3 opacity-75">
				{#each data.resolved as family (family.id)}
					<div class="bg-gray-800 rounded-lg border border-gray-700 p-4">
						<div class="flex items-start justify-between gap-4">
							<div class="flex-1">
								<div class="flex items-center gap-2 mb-1">
									<span class="text-lg">✓</span>
									<h3 class="font-medium text-gray-100">{family.name}</h3>
								</div>
								<p class="text-sm text-gray-400 mb-1">
									Companionship: {family.companionshipName}
								</p>
								{#if family.actionTakenAt}
									<p class="text-xs text-gray-500 mb-2">
										Resolved {formatDate(family.actionTakenAt)}
									</p>
								{/if}
								{#if family.actionNotes}
									<p class="text-sm text-green-400 bg-gray-700 p-2 rounded">
										Action: {family.actionNotes}
									</p>
								{/if}
							</div>
							<form method="POST" action="?/undoAction" use:enhance>
								<input type="hidden" name="familyId" value={family.id} />
								<button
									type="submit"
									class="px-3 py-1 text-sm text-gray-400 border border-gray-600 rounded-md hover:bg-gray-700"
								>
									Undo
								</button>
							</form>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>

<!-- Action Taken Modal -->
{#if actionModalFamily}
	<div 
		class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
		onclick={() => actionModalFamily = null}
	>
		<div 
			class="bg-gray-800 rounded-lg p-6 w-full max-w-md m-4 border border-gray-700"
			onclick={(e) => e.stopPropagation()}
		>
			<h3 class="text-lg font-semibold mb-2 text-gray-100">Mark as Resolved</h3>
			<p class="text-sm text-gray-400 mb-4">{actionModalFamily.name}</p>
			<form 
				method="POST" 
				action="?/markActionTaken" 
				use:enhance={() => {
					return async ({ update }) => {
						await update();
						actionModalFamily = null;
						actionNotes = '';
					};
				}}
			>
				<input type="hidden" name="familyId" value={actionModalFamily.id} />
				<div class="mb-4">
					<label for="actionNotes" class="block text-sm font-medium text-gray-300 mb-1">
						What action was taken?
					</label>
					<textarea
						id="actionNotes"
						name="actionNotes"
						bind:value={actionNotes}
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
						rows="3"
						placeholder="Describe the action taken..."
					></textarea>
				</div>
				<div class="flex gap-2 justify-end">
					<button
						type="button"
						onclick={() => actionModalFamily = null}
						class="px-4 py-2 text-gray-400 hover:text-gray-200"
					>
						Cancel
					</button>
					<button
						type="submit"
						class="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
					>
						Mark Resolved
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
