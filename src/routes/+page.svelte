<script lang="ts">
	import { enhance } from '$app/forms';
	
	let { data, form } = $props();
</script>

<div class="min-h-screen flex items-center justify-center">
	<div class="bg-gray-800 p-8 rounded-lg shadow-lg border border-gray-700 w-full max-w-md">
		<h1 class="text-2xl font-bold text-center mb-6 text-gray-100">
			Ministering Interviews
		</h1>

		{#if form?.error}
			<div class="bg-red-900/50 text-red-400 p-3 rounded mb-4 text-sm border border-red-800">
				{form.error}
			</div>
		{/if}

		{#if data.passwordSet}
			<!-- Login form -->
			<form method="POST" action="?/login" use:enhance>
				<div class="mb-4">
					<label for="password" class="block text-sm font-medium text-gray-300 mb-1">
						Password
					</label>
					<input
						type="password"
						id="password"
						name="password"
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="Enter password"
						required
					/>
				</div>
				<button
					type="submit"
					class="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
				>
					Sign In
				</button>
			</form>
		{:else}
			<!-- First-time setup -->
			<p class="text-gray-400 mb-4 text-sm">
				Welcome! Set a password to protect your data.
			</p>
			<form method="POST" action="?/setup" use:enhance>
				<div class="mb-4">
					<label for="password" class="block text-sm font-medium text-gray-300 mb-1">
						Password
					</label>
					<input
						type="password"
						id="password"
						name="password"
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="Choose a password"
						required
					/>
				</div>
				<div class="mb-4">
					<label for="confirm" class="block text-sm font-medium text-gray-300 mb-1">
						Confirm Password
					</label>
					<input
						type="password"
						id="confirm"
						name="confirm"
						class="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
						placeholder="Confirm password"
						required
					/>
				</div>
				<button
					type="submit"
					class="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
				>
					Set Password
				</button>
			</form>
		{/if}
	</div>
</div>
