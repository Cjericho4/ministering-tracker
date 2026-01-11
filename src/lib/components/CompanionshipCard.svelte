<script lang="ts">
	import { enhance } from '$app/forms';
	import type { CompanionshipStatus, ContactStatus } from '$lib/db/schema';
	
	interface Member {
		id: number;
		name: string;
		notes: string | null;
	}
	
	interface Family {
		id: number;
		name: string;
		contactStatus: ContactStatus;
		notes: string | null;
		starred: boolean;
	}
	
	interface Companionship {
		id: number;
		status: CompanionshipStatus;
		scheduledAt: Date | null;
		interviewedAt: Date | null;
		members: Member[];
		families: Family[];
	}
	
	let { companionship }: { companionship: Companionship } = $props();
	
	let expanded = $state(false);
	let showScheduleModal = $state(false);
	let pendingStatus = $state<string | null>(null);
	
	const statusColors: Record<CompanionshipStatus, string> = {
		pending: 'bg-gray-600 text-gray-200',
		scheduled: 'bg-amber-700 text-amber-100',
		interviewed: 'bg-green-700 text-green-100',
		no_answer: 'bg-red-700 text-red-100'
	};
	
	const statusLabels: Record<CompanionshipStatus, string> = {
		pending: 'Pending',
		scheduled: 'Scheduled',
		interviewed: 'Interviewed',
		no_answer: 'No Answer'
	};
	
	const contactLabels: Record<ContactStatus, string> = {
		contacted: '✓ Contacted',
		unable_to_contact: '◐ Unable to Contact',
		not_contacted: '○ Not Contacted',
		no_contact: '⊘ Asked Not to Contact'
	};
	
	const contactColors: Record<ContactStatus, string> = {
		contacted: 'text-green-400',
		unable_to_contact: 'text-amber-400',
		not_contacted: 'text-gray-400',
		no_contact: 'text-orange-400'
	};
	
	function getMemberNames(): string {
		return companionship.members.map(m => m.name).join(' & ');
	}
	
	function formatScheduledTime(date: Date | null): string {
		if (!date) return '';
		const d = new Date(date);
		return d.toLocaleString('en-US', { 
			weekday: 'short',
			month: 'short', 
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}
	
	function handleStatusChange(e: Event) {
		const select = e.currentTarget as HTMLSelectElement;
		const newStatus = select.value;
		
		if (newStatus === 'scheduled') {
			// Show modal to pick date/time
			pendingStatus = newStatus;
			showScheduleModal = true;
			// Reset select to current value
			select.value = companionship.status;
		} else {
			// Submit directly
			select.form?.requestSubmit();
		}
	}
</script>

<div class="bg-gray-800 rounded-lg shadow-sm border border-gray-700 overflow-hidden">
	<!-- Header -->
	<div 
		class="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-750"
		onclick={() => expanded = !expanded}
	>
		<div class="flex items-center gap-3">
			<span class="text-gray-500">{expanded ? '▼' : '▶'}</span>
			<div>
				<h3 class="font-medium text-gray-100">{getMemberNames()}</h3>
				{#if companionship.status === 'interviewed' && companionship.interviewedAt}
					<p class="text-xs text-green-400 font-medium">✓ Completed {formatScheduledTime(companionship.interviewedAt)}</p>
				{:else if companionship.status === 'scheduled' && companionship.scheduledAt}
					<p class="text-xs text-amber-400 font-medium">📅 {formatScheduledTime(companionship.scheduledAt)}</p>
				{:else}
					<p class="text-xs text-gray-400">{companionship.families.length} families assigned</p>
				{/if}
			</div>
		</div>
		
		<form method="POST" action="?/updateStatus" use:enhance onclick={(e) => e.stopPropagation()}>
			<input type="hidden" name="id" value={companionship.id} />
			<input type="hidden" name="scheduledAt" value="" />
			<select 
				name="status" 
				class="text-sm px-3 py-1 rounded-full border-0 {statusColors[companionship.status]} cursor-pointer focus:ring-2 focus:ring-blue-500"
				value={companionship.status}
				onchange={handleStatusChange}
			>
				<option value="pending">Pending</option>
				<option value="scheduled">Scheduled</option>
				<option value="interviewed">Interviewed</option>
				<option value="no_answer">No Answer</option>
			</select>
		</form>
	</div>
	
	<!-- Expanded Content -->
	{#if expanded}
		<div class="border-t border-gray-700 p-4 bg-gray-850">
			<!-- Members Section -->
			<div class="mb-4">
				<h4 class="text-sm font-medium text-gray-300 mb-2">Members</h4>
				<div class="space-y-2">
					{#each companionship.members as member}
						<div class="bg-gray-700 p-3 rounded border border-gray-600">
							<p class="font-medium text-gray-100">{member.name}</p>
							{#if member.notes}
								<p class="text-sm text-gray-300 mt-1">{member.notes}</p>
							{:else}
								<p class="text-sm text-gray-500 mt-1 italic">No notes</p>
							{/if}
						</div>
					{/each}
				</div>
			</div>
			
			<!-- Families Section -->
			<div class="mb-4">
				<h4 class="text-sm font-medium text-gray-300 mb-2">Assigned Families</h4>
				{#if companionship.families.length === 0}
					<p class="text-sm text-gray-500 italic">No families assigned</p>
				{:else}
					<div class="space-y-2">
						{#each companionship.families as family}
							<div class="bg-gray-700 p-3 rounded border border-gray-600">
								<div class="flex items-center justify-between">
									<div class="flex items-center gap-2">
										<form method="POST" action="?/toggleStar" use:enhance>
											<input type="hidden" name="familyId" value={family.id} />
											<button 
												type="submit" 
												class="text-lg hover:scale-110 transition-transform"
												onclick={(e) => e.stopPropagation()}
											>
												{family.starred ? '⭐' : '☆'}
											</button>
										</form>
										<p class="font-medium text-gray-100">{family.name}</p>
									</div>
									<form method="POST" action="?/updateFamilyStatus" use:enhance onclick={(e) => e.stopPropagation()}>
										<input type="hidden" name="familyId" value={family.id} />
										<select 
											name="contactStatus" 
											class="text-sm px-2 py-1 rounded bg-gray-600 border border-gray-500 {contactColors[family.contactStatus]} cursor-pointer focus:ring-2 focus:ring-blue-500"
											onchange={(e) => e.currentTarget.form?.requestSubmit()}
										>
											{#each Object.entries(contactLabels) as [value, label]}
												<option value={value} selected={family.contactStatus === value}>{label}</option>
											{/each}
										</select>
									</form>
								</div>
								{#if family.notes}
									<p class="text-sm text-gray-300 mt-1">{family.notes}</p>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
			
			<!-- Actions -->
			<div class="flex gap-2 pt-2 border-t border-gray-700">
				<a 
					href="/dashboard/companionship/{companionship.id}"
					class="text-sm text-blue-400 hover:text-blue-300"
				>
					Edit Companionship
				</a>
			</div>
		</div>
	{/if}
</div>

<!-- Schedule Modal -->
{#if showScheduleModal}
	<div 
		class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
		onclick={() => { showScheduleModal = false; pendingStatus = null; }}
	>
		<div 
			class="bg-gray-800 rounded-lg p-6 w-full max-w-sm m-4 border border-gray-700"
			onclick={(e) => e.stopPropagation()}
		>
			<h3 class="text-lg font-semibold mb-4 text-gray-100">Schedule Interview</h3>
			<p class="text-sm text-gray-400 mb-4">{getMemberNames()}</p>
			<form 
				method="POST" 
				action="?/updateStatus" 
				use:enhance={() => {
					return async ({ update }) => {
						await update();
						showScheduleModal = false;
						pendingStatus = null;
					};
				}}
			>
				<input type="hidden" name="id" value={companionship.id} />
				<input type="hidden" name="status" value="scheduled" />
				<div class="mb-4">
					<label for="scheduledAt-{companionship.id}" class="block text-sm font-medium text-gray-300 mb-1">
						Date & Time
					</label>
					<input
						type="datetime-local"
						id="scheduledAt-{companionship.id}"
						name="scheduledAt"
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
						required
					/>
				</div>
				<div class="flex gap-2 justify-end">
					<button
						type="button"
						onclick={() => { showScheduleModal = false; pendingStatus = null; }}
						class="px-4 py-2 text-gray-400 hover:text-gray-200"
					>
						Cancel
					</button>
					<button
						type="submit"
						class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
					>
						Schedule
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
