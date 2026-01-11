<script lang="ts">
	import { enhance } from '$app/forms';
	import CompanionshipCard from '$lib/components/CompanionshipCard.svelte';
	
	let { data } = $props();
	
	let showCompleted = $state(false);
	let showScheduled = $state(true);
	let showAddModal = $state(false);
	let showAddFamiliesModal = $state(false);
	let newCompanionshipId = $state<number | null>(null);
	let newCompanionshipName = $state('');
	let familiesToAdd = $state<string[]>([]);
	let familyInput = $state('');
	
	// Split active into scheduled and other
	let scheduled = $derived(data.active.filter(c => c.status === 'scheduled'));
	let toInterview = $derived(data.active.filter(c => c.status !== 'scheduled'));
	
	function addFamilyToList() {
		if (familyInput.trim()) {
			familiesToAdd = [...familiesToAdd, familyInput.trim()];
			familyInput = '';
		}
	}
	
	function removeFamilyFromList(index: number) {
		familiesToAdd = familiesToAdd.filter((_, i) => i !== index);
	}
	
	function resetAddFlow() {
		showAddModal = false;
		showAddFamiliesModal = false;
		newCompanionshipId = null;
		newCompanionshipName = '';
		familiesToAdd = [];
		familyInput = '';
	}
</script>

<div class="max-w-4xl mx-auto p-4">
	<!-- Header -->
	<div class="flex items-center justify-between mb-6">
		<div>
			<h1 class="text-2xl font-bold text-gray-100">Ministering Interviews</h1>
			<p class="text-gray-400 text-sm">{data.quarter}</p>
		</div>
		<div class="flex gap-2">
			<a
				href="/dashboard/actions"
				class="bg-amber-700 text-amber-100 px-4 py-2 rounded-md hover:bg-amber-600 transition-colors text-sm font-medium"
			>
				⭐ Actions
			</a>
			<button
				onclick={() => showAddModal = true}
				class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
			>
				+ Add
			</button>
			<a
				href="/dashboard/settings"
				class="bg-gray-700 text-gray-300 px-4 py-2 rounded-md hover:bg-gray-600 transition-colors text-sm"
			>
				⚙️
			</a>
			<form method="POST" action="?/logout" use:enhance>
				<button
					type="submit"
					class="bg-gray-700 text-gray-300 px-4 py-2 rounded-md hover:bg-gray-600 transition-colors text-sm"
				>
					Logout
				</button>
			</form>
		</div>
	</div>

	<!-- Scheduled Interviews -->
	{#if scheduled.length > 0}
		<section class="mb-8">
			<button
				onclick={() => showScheduled = !showScheduled}
				class="flex items-center gap-2 text-gray-400 hover:text-gray-200 mb-3"
			>
				<span class="text-sm">{showScheduled ? '▼' : '▶'}</span>
				<h2 class="text-lg font-semibold text-amber-400">
					Scheduled ({scheduled.length})
				</h2>
			</button>
			{#if showScheduled}
				<div class="space-y-3">
					{#each scheduled as companionship (companionship.id)}
						<CompanionshipCard {companionship} />
					{/each}
				</div>
			{/if}
		</section>
	{/if}

	<!-- Active Companionships -->
	<section class="mb-8">
		<h2 class="text-lg font-semibold text-gray-300 mb-3">
			To Interview ({toInterview.length})
		</h2>
		{#if toInterview.length === 0 && scheduled.length === 0}
			<p class="text-gray-400 text-sm bg-gray-800 p-4 rounded-lg border border-gray-700">
				No companionships to interview. Add one to get started!
			</p>
		{:else if toInterview.length === 0}
			<p class="text-gray-400 text-sm bg-gray-800 p-4 rounded-lg border border-gray-700">
				All remaining companionships are scheduled!
			</p>
		{:else}
			<div class="space-y-3">
				{#each toInterview as companionship (companionship.id)}
					<CompanionshipCard {companionship} />
				{/each}
			</div>
		{/if}
	</section>

	<!-- Completed Companionships -->
	<section>
		<button
			onclick={() => showCompleted = !showCompleted}
			class="flex items-center gap-2 text-gray-400 hover:text-gray-200 mb-3"
		>
			<span class="text-sm">{showCompleted ? '▼' : '▶'}</span>
			<h2 class="text-lg font-semibold text-gray-300">
				Completed ({data.completed.length})
			</h2>
		</button>
		{#if showCompleted && data.completed.length > 0}
			<div class="space-y-3 opacity-75">
				{#each data.completed as companionship (companionship.id)}
					<CompanionshipCard {companionship} />
				{/each}
			</div>
		{/if}
	</section>
</div>

<!-- Add Companionship Modal - Step 1 -->
{#if showAddModal}
	<div class="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onclick={() => resetAddFlow()}>
		<div class="bg-gray-800 rounded-lg p-6 w-full max-w-md m-4 border border-gray-700" onclick={(e) => e.stopPropagation()}>
			<h3 class="text-lg font-semibold mb-4 text-gray-100">Add Companionship</h3>
			<form method="POST" action="?/addCompanionship" use:enhance={() => {
				return async ({ result, update }) => {
					if (result.type === 'success' && result.data) {
						const data = result.data as { companionshipId: number; companionshipName: string };
						newCompanionshipId = data.companionshipId;
						newCompanionshipName = data.companionshipName;
						showAddModal = false;
						showAddFamiliesModal = true;
					}
					await update();
				};
			}}>
				<div class="mb-4">
					<label for="member1" class="block text-sm font-medium text-gray-300 mb-1">
						Member 1 *
					</label>
					<input
						type="text"
						id="member1"
						name="member1"
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Name"
						required
					/>
				</div>
				<div class="mb-4">
					<label for="member2" class="block text-sm font-medium text-gray-300 mb-1">
						Member 2
					</label>
					<input
						type="text"
						id="member2"
						name="member2"
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Name (optional)"
					/>
				</div>
				<div class="flex gap-2 justify-end">
					<button
						type="button"
						onclick={() => resetAddFlow()}
						class="px-4 py-2 text-gray-400 hover:text-gray-200"
					>
						Cancel
					</button>
					<button
						type="submit"
						class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
					>
						Next
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Add Families Modal - Step 2 -->
{#if showAddFamiliesModal && newCompanionshipId}
	<div class="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
		<div class="bg-gray-800 rounded-lg p-6 w-full max-w-md m-4 border border-gray-700">
			<h3 class="text-lg font-semibold mb-1 text-gray-100">Assign Families</h3>
			<p class="text-sm text-gray-400 mb-4">{newCompanionshipName}</p>
			
			<!-- Family input -->
			<div class="flex gap-2 mb-4">
				<input
					type="text"
					bind:value={familyInput}
					class="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
					placeholder="Family name"
					onkeydown={(e) => {
						if (e.key === 'Enter') {
							e.preventDefault();
							addFamilyToList();
						}
					}}
				/>
				<button
					type="button"
					onclick={addFamilyToList}
					class="px-4 py-2 bg-gray-700 text-gray-200 rounded-md hover:bg-gray-600 border border-gray-600"
				>
					Add
				</button>
			</div>
			
			<!-- Family list -->
			{#if familiesToAdd.length > 0}
				<div class="mb-4 space-y-2 max-h-48 overflow-y-auto">
					{#each familiesToAdd as family, index}
						<div class="flex items-center justify-between bg-gray-700 px-3 py-2 rounded-md">
							<span class="text-gray-200">{family}</span>
							<button
								type="button"
								onclick={() => removeFamilyFromList(index)}
								class="text-gray-400 hover:text-red-400"
							>
								✕
							</button>
						</div>
					{/each}
				</div>
			{:else}
				<p class="text-gray-500 text-sm mb-4">No families added yet.</p>
			{/if}
			
			<!-- Actions -->
			<form method="POST" action="?/addFamiliesToCompanionship" use:enhance={() => {
				return async ({ update }) => {
					await update();
					resetAddFlow();
				};
			}}>
				<input type="hidden" name="companionshipId" value={newCompanionshipId} />
				<input type="hidden" name="families" value={JSON.stringify(familiesToAdd)} />
				<div class="flex gap-2 justify-end">
					<button
						type="button"
						onclick={() => resetAddFlow()}
						class="px-4 py-2 text-gray-400 hover:text-gray-200"
					>
						Skip
					</button>
					<button
						type="submit"
						class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
					>
						Done
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
