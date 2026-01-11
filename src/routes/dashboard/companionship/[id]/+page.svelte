<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ContactStatus } from '$lib/db/schema';
	
	let { data } = $props();
	
	let showAddMember = $state(false);
	let showAddFamily = $state(false);
	
	const contactOptions: { value: ContactStatus; label: string }[] = [
		{ value: 'contacted', label: 'Contacted' },
		{ value: 'unable_to_contact', label: 'Unable to Contact' },
		{ value: 'not_contacted', label: 'Not Contacted' },
		{ value: 'no_contact', label: 'Asked Not to Contact' }
	];
</script>

<div class="max-w-2xl mx-auto p-4">
	<!-- Header -->
	<div class="mb-6">
		<a href="/dashboard" class="text-blue-400 hover:text-blue-300 text-sm mb-2 inline-block">
			← Back to Dashboard
		</a>
		<h1 class="text-2xl font-bold text-gray-100">
			{data.members.map(m => m.name).join(' & ')}
		</h1>
	</div>

	<!-- Members Section -->
	<section class="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-4 mb-6">
		<div class="flex items-center justify-between mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Companionship</h2>
			<button
				onclick={() => showAddMember = true}
				class="text-sm text-blue-400 hover:text-blue-300"
			>
				+ Add Member
			</button>
		</div>
		
		<div class="space-y-4">
			{#each data.members as member (member.id)}
				<div class="border border-gray-700 rounded-lg p-4 bg-gray-750">
					<form method="POST" action="?/updateMember" use:enhance>
						<input type="hidden" name="id" value={member.id} />
						<div class="flex-1">
							<input
								type="text"
								name="name"
								defaultValue={member.name}
								class="font-medium text-gray-100 bg-transparent border-b border-transparent hover:border-gray-500 focus:border-blue-500 focus:outline-none w-full"
							/>
							<textarea
								name="notes"
								placeholder="Notes about this member..."
								class="mt-2 w-full text-sm text-gray-300 bg-gray-700 rounded p-2 border border-gray-600 focus:border-blue-500 focus:outline-none resize-none placeholder-gray-500"
								rows="2"
							>{member.notes || ''}</textarea>
						</div>
						<div class="flex gap-4 mt-3">
							<button type="submit" class="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 active:bg-blue-800">Save</button>
							<button 
								type="button"
								class="px-4 py-2 text-sm text-red-400 border border-red-700 rounded-md hover:bg-red-900/30 active:bg-red-900/50"
								onclick={() => {
									if (confirm('Remove this member?')) {
										const form = document.createElement('form');
										form.method = 'POST';
										form.action = '?/deleteMember';
										const input = document.createElement('input');
										input.type = 'hidden';
										input.name = 'id';
										input.value = String(member.id);
										form.appendChild(input);
										document.body.appendChild(form);
										form.submit();
									}
								}}
							>Remove</button>
						</div>
					</form>
				</div>
			{/each}
		</div>
		
		{#if showAddMember}
			<form method="POST" action="?/addMember" use:enhance={() => {
				return async ({ update }) => {
					await update();
					showAddMember = false;
				};
			}} class="mt-4 border border-dashed border-gray-600 rounded-lg p-4">
				<input
					type="text"
					name="name"
					placeholder="Member name"
					class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
					required
				/>
				<div class="flex gap-2 mt-2">
					<button type="submit" class="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">Add</button>
					<button type="button" onclick={() => showAddMember = false} class="text-sm text-gray-400 hover:text-gray-200">Cancel</button>
				</div>
			</form>
		{/if}
	</section>

	<!-- Families Section -->
	<section class="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-4">
		<div class="flex items-center justify-between mb-4">
			<h2 class="text-lg font-semibold text-gray-200">Assigned Families</h2>
			<button
				onclick={() => showAddFamily = true}
				class="text-sm text-blue-400 hover:text-blue-300"
			>
				+ Add Family
			</button>
		</div>
		
		{#if data.families.length === 0 && !showAddFamily}
			<p class="text-gray-500 text-sm">No families assigned yet.</p>
		{/if}
		
		<div class="space-y-4">
			{#each data.families as family (family.id)}
				<div class="border border-gray-700 rounded-lg p-4 bg-gray-750">
					<div class="flex items-center justify-between mb-2">
						<form method="POST" action="?/toggleStar" use:enhance>
							<input type="hidden" name="familyId" value={family.id} />
							<button 
								type="submit" 
								class="text-xl hover:scale-110 transition-transform"
							>
								{family.starred ? '⭐' : '☆'}
							</button>
						</form>
					</div>
					<form method="POST" action="?/updateFamily" use:enhance>
						<input type="hidden" name="id" value={family.id} />
						<div class="flex-1">
							<input
								type="text"
								name="name"
								defaultValue={family.name}
								class="font-medium text-gray-100 bg-transparent border-b border-transparent hover:border-gray-500 focus:border-blue-500 focus:outline-none w-full"
							/>
							<div class="mt-2">
								<select 
									name="contactStatus" 
									class="text-sm px-3 py-1 rounded bg-gray-700 border border-gray-600 text-gray-100 focus:border-blue-500 focus:outline-none"
								>
									{#each contactOptions as option}
										<option value={option.value} selected={family.contactStatus === option.value}>{option.label}</option>
									{/each}
								</select>
							</div>
							<textarea
								name="notes"
								placeholder="Notes from interview about this family..."
								class="mt-2 w-full text-sm text-gray-300 bg-gray-700 rounded p-2 border border-gray-600 focus:border-blue-500 focus:outline-none resize-none placeholder-gray-500"
								rows="2"
							>{family.notes || ''}</textarea>
						</div>
						<div class="flex gap-4 mt-3">
							<button type="submit" class="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 active:bg-blue-800">Save</button>
							<button 
								type="button"
								class="px-4 py-2 text-sm text-red-400 border border-red-700 rounded-md hover:bg-red-900/30 active:bg-red-900/50"
								onclick={() => {
									if (confirm('Remove this family?')) {
										const form = document.createElement('form');
										form.method = 'POST';
										form.action = '?/deleteFamily';
										const input = document.createElement('input');
										input.type = 'hidden';
										input.name = 'id';
										input.value = String(family.id);
										form.appendChild(input);
										document.body.appendChild(form);
										form.submit();
									}
								}}
							>Remove</button>
						</div>
					</form>
				</div>
			{/each}
		</div>
		
		{#if showAddFamily}
			<form method="POST" action="?/addFamily" use:enhance={() => {
				return async ({ update }) => {
					await update();
					showAddFamily = false;
				};
			}} class="mt-4 border border-dashed border-gray-600 rounded-lg p-4">
				<input
					type="text"
					name="name"
					placeholder="Family name"
					class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
					required
				/>
				<div class="flex gap-2 mt-2">
					<button type="submit" class="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">Add</button>
					<button type="button" onclick={() => showAddFamily = false} class="text-sm text-gray-400 hover:text-gray-200">Cancel</button>
				</div>
			</form>
		{/if}
	</section>

	<!-- Delete Section -->
	<section class="mt-8 pt-6 border-t border-gray-700">
		<form method="POST" action="/dashboard?/deleteCompanionship" use:enhance={() => {
			return async ({ result }) => {
				if (result.type === 'success') {
					window.location.href = '/dashboard';
				}
			};
		}}>
			<input type="hidden" name="id" value={data.companionship.id} />
			<button 
				type="submit" 
				class="px-4 py-2 text-sm text-red-400 border border-red-700 rounded-md hover:bg-red-900/30 active:bg-red-900/50"
				onclick={(e) => {
					if (!confirm('Delete this companionship? This cannot be undone.')) {
						e.preventDefault();
					}
				}}
			>
				Delete Companionship
			</button>
		</form>
	</section>
</div>
