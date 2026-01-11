<script lang="ts">
	import { enhance } from '$app/forms';
	
	let { data, form } = $props();
	
	let showRolloverConfirm = $state(false);
	let selectedNewQuarter = $state('');
	
	// Generate next quarter
	function getNextQuarter(current: string): string {
		const [year, q] = current.split('-Q');
		const quarterNum = parseInt(q);
		if (quarterNum === 4) {
			return `${parseInt(year) + 1}-Q1`;
		}
		return `${year}-Q${quarterNum + 1}`;
	}
	
	const nextQuarter = getNextQuarter(data.currentQuarter);
</script>

<div class="max-w-2xl mx-auto p-4">
	<!-- Header -->
	<div class="mb-6">
		<a href="/dashboard" class="text-blue-400 hover:text-blue-300 text-sm mb-2 inline-block">
			← Back to Dashboard
		</a>
		<h1 class="text-2xl font-bold text-gray-100">Settings</h1>
	</div>

	<!-- Quarter Management -->
	<section class="bg-gray-800 rounded-lg border border-gray-700 p-6 mb-6">
		<h2 class="text-lg font-semibold text-gray-100 mb-4">Quarter Management</h2>
		
		<div class="mb-4">
			<p class="text-sm text-gray-400 mb-1">Current Calendar Quarter</p>
			<p class="text-gray-100 font-medium">{data.currentQuarter}</p>
		</div>
		
		<div class="mb-6">
			<p class="text-sm text-gray-400 mb-1">Active Quarter (viewing)</p>
			<p class="text-gray-100 font-medium">{data.activeQuarter}</p>
		</div>

		{#if form?.action === 'quarter' && form?.success}
			<div class="bg-green-900/50 text-green-400 p-3 rounded mb-4 text-sm border border-green-800">
				{form.message}
			</div>
		{/if}

		{#if form?.action === 'quarter' && form?.error}
			<div class="bg-red-900/50 text-red-400 p-3 rounded mb-4 text-sm border border-red-800">
				{form.error}
			</div>
		{/if}
		
		<!-- Switch Quarter -->
		{#if data.quartersWithData.length > 1}
			<div class="mb-6">
				<h3 class="text-sm font-medium text-gray-300 mb-2">Switch to Previous Quarter</h3>
				<form method="POST" action="?/switchQuarter" use:enhance class="flex gap-2">
					<select 
						name="quarter" 
						class="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
					>
						{#each data.quartersWithData as quarter}
							<option value={quarter} selected={quarter === data.activeQuarter}>{quarter}</option>
						{/each}
					</select>
					<button 
						type="submit"
						class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
					>
						Switch
					</button>
				</form>
			</div>
		{/if}

		<!-- Rollover Quarter -->
		<div class="border-t border-gray-700 pt-6">
			<h3 class="text-sm font-medium text-gray-300 mb-2">Start New Quarter</h3>
			<p class="text-sm text-gray-400 mb-4">
				Copy all companionships and families to a new quarter with reset statuses. 
				Starred items with incomplete actions will carry over.
			</p>
			
			{#if form?.action === 'rollover' && form?.success}
				<div class="bg-green-900/50 text-green-400 p-3 rounded mb-4 text-sm border border-green-800">
					{form.message}
				</div>
			{/if}

			{#if form?.action === 'rollover' && form?.error}
				<div class="bg-red-900/50 text-red-400 p-3 rounded mb-4 text-sm border border-red-800">
					{form.error}
				</div>
			{/if}
			
			<button 
				onclick={() => { showRolloverConfirm = true; selectedNewQuarter = nextQuarter; }}
				class="px-4 py-2 bg-amber-600 text-white rounded-md hover:bg-amber-700"
			>
				Roll Over to {nextQuarter}
			</button>
		</div>
	</section>

	<!-- Change Password -->
	<section class="bg-gray-800 rounded-lg border border-gray-700 p-6">
		<h2 class="text-lg font-semibold text-gray-100 mb-4">Change Password</h2>
		
		{#if form?.action === 'password' && form?.success}
			<div class="bg-green-900/50 text-green-400 p-3 rounded mb-4 text-sm border border-green-800">
				{form.message}
			</div>
		{/if}

		{#if form?.action === 'password' && form?.error}
			<div class="bg-red-900/50 text-red-400 p-3 rounded mb-4 text-sm border border-red-800">
				{form.error}
			</div>
		{/if}
		
		<form method="POST" action="?/changePassword" use:enhance>
			<div class="mb-4">
				<label for="currentPassword" class="block text-sm font-medium text-gray-300 mb-1">
					Current Password
				</label>
				<input
					type="password"
					id="currentPassword"
					name="currentPassword"
					class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
					required
				/>
			</div>
			<div class="mb-4">
				<label for="newPassword" class="block text-sm font-medium text-gray-300 mb-1">
					New Password
				</label>
				<input
					type="password"
					id="newPassword"
					name="newPassword"
					class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
					required
				/>
			</div>
			<div class="mb-4">
				<label for="confirmPassword" class="block text-sm font-medium text-gray-300 mb-1">
					Confirm New Password
				</label>
				<input
					type="password"
					id="confirmPassword"
					name="confirmPassword"
					class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
					required
				/>
			</div>
			<button 
				type="submit"
				class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
			>
				Change Password
			</button>
		</form>
	</section>
</div>

<!-- Rollover Confirmation Modal -->
{#if showRolloverConfirm}
	<div 
		class="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
		onclick={() => showRolloverConfirm = false}
	>
		<div 
			class="bg-gray-800 rounded-lg p-6 w-full max-w-md m-4 border border-gray-700"
			onclick={(e) => e.stopPropagation()}
		>
			<h3 class="text-lg font-semibold mb-2 text-gray-100">Confirm Quarter Rollover</h3>
			<p class="text-sm text-gray-400 mb-4">
				This will create a new quarter <strong class="text-gray-200">{selectedNewQuarter}</strong> with all companionships and families copied over. Statuses will be reset to "Pending" and "Not Contacted".
			</p>
			<p class="text-sm text-amber-400 mb-4">
				⚠️ Quarters older than 4 will be permanently deleted.
			</p>
			
			<form 
				method="POST" 
				action="?/rolloverQuarter" 
				use:enhance={() => {
					return async ({ update }) => {
						await update();
						showRolloverConfirm = false;
					};
				}}
			>
				<input type="hidden" name="newQuarter" value={selectedNewQuarter} />
				<div class="flex gap-2 justify-end">
					<button
						type="button"
						onclick={() => showRolloverConfirm = false}
						class="px-4 py-2 text-gray-400 hover:text-gray-200"
					>
						Cancel
					</button>
					<button
						type="submit"
						class="bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700"
					>
						Roll Over
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
