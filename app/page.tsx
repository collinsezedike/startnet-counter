"use client";

import { useEffect, useState } from "react";
import { Abi, Call, Contract } from "starknet";
import { motion, AnimatePresence } from "framer-motion";
import {
	Plus,
	Minus,
	RotateCcw,
	Hash,
	WalletMinimal,
	Loader2,
} from "lucide-react";
import {
	RequestResult,
	useAccount,
	useBalance,
	useContract,
	useReadContract,
	useSendTransaction,
	useTransactionReceipt,
} from "@starknet-react/core";

import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IncreaseButton } from "@/components/IncreaseButton";
import { DecreaseButton } from "@/components/DecreaseButton";
import { COUNTER_ABI } from "@/abi/counter_abi";
import { COUNTER_CONTRACT_ADDRESS } from "@/lib/utils";
import { STRK_SEPOLIA, USDC_SEPOLIA } from "@/lib/coins";

export default function Home() {
	const { address } = useAccount();
	const { contract } = useContract({
		abi: COUNTER_ABI as Abi,
		address: COUNTER_CONTRACT_ADDRESS,
	});

	const [stepValue, setStepValue] = useState<string>("1");
	const [isTxProcessing, setIsTxProcessing] = useState(false);
	const [isUsdcLoading, setIsUsdcLoading] = useState(true);
	const [usdcBalance, setUsdcBalance] = useState<string>("0.00");

	const { data: strkBalance, isLoading: isStrkLoading } = useBalance({
		address,
		token: STRK_SEPOLIA,
		watch: true,
	});

	useEffect(() => {
		async function fetchUSDC() {
			if (!address) return;
			try {
				const erc20Abi = [
					{
						name: "balanceOf",
						type: "function",
						inputs: [{ name: "account", type: "felt" }],
						outputs: [{ name: "balance", type: "Uint256" }],
						state_mutability: "view",
					},
				];
				const usdcContract = new Contract({
					abi: erc20Abi,
					address: USDC_SEPOLIA,
				});

				const result = await usdcContract.balanceOf(address);
				setUsdcBalance(Number(result.balance).toFixed(2));
			} catch (e) {
				console.error("USDC fetch error:", e);
			} finally {
				setIsUsdcLoading(false);
			}
		}

		fetchUSDC();
		const interval = setInterval(fetchUSDC, 10000);
		return () => clearInterval(interval);
	}, [address]);

	const {
		data: count,
		refetch: refetchCount,
		isLoading: isCountLoading,
	} = useReadContract({
		abi: COUNTER_ABI as Abi,
		functionName: "get_count",
		address: COUNTER_CONTRACT_ADDRESS,
		args: [],
		refetchInterval: 10000,
	});

	const { send: increaseByOne } = useSendTransaction({
		calls:
			contract && address
				? [contract.populate("increase_count_by_one", [])]
				: undefined,
	});

	const { send: decreaseByOne } = useSendTransaction({
		calls:
			contract && address
				? [contract.populate("decrease_count_by_one", [])]
				: undefined,
	});

	const { send: increaseByStep } = useSendTransaction({
		calls:
			contract && address && stepValue
				? [contract.populate("increase_count", [stepValue])]
				: undefined,
	});

	const { send: decreaseByStep } = useSendTransaction({
		calls:
			contract && address && stepValue
				? [contract.populate("decrease_count", [stepValue])]
				: undefined,
	});

	const handleExecuteTx = async (action: (args?: Call[]) => void) => {
		if (!address || !contract) return;
		setIsTxProcessing(true);
		try {
			action();
		} catch (e) {
			console.error(e);
		} finally {
			setIsTxProcessing(false);
		}
	};

	return (
		<main className="min-h-screen flex flex-col bg-background selection:bg-primary/20">
			<Navbar />

			<div className="flex-1 flex flex-col items-center justify-center p-4 pt-24 relative overflow-hidden">
				<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

				<div className="relative z-10 flex flex-col items-center gap-6 w-full max-w-[350px]">
					<AnimatePresence>
						{address && (
							<motion.div
								initial={{ opacity: 0, y: -20 }}
								animate={{ opacity: 1, y: 0 }}
								className="w-full bg-card/40 backdrop-blur-xl border border-border/40 p-5 rounded-[2rem] shadow-lg flex flex-col gap-3"
							>
								<div className="flex items-center gap-2 mb-1">
									<WalletMinimal className="h-4 w-4 text-primary" />
									<span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
										Portfolio
									</span>
								</div>

								<div className="flex justify-between items-center bg-background/30 p-3 rounded-xl border border-border/20">
									<div className="flex items-center gap-2">
										<div className="h-9 w-9 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
											STRK
										</div>
										<span className="text-sm font-medium">
											STRK
										</span>
									</div>
									{isStrkLoading ? (
										<div className="h-4 w-16 bg-muted animate-pulse rounded" />
									) : (
										<span className="text-sm font-bold tabular-nums">
											{strkBalance
												? Number(
														strkBalance.formatted,
													).toFixed(4)
												: "0.00"}
										</span>
									)}
								</div>

								<div className="flex justify-between items-center bg-background/30 p-3 rounded-xl border border-border/20">
									<div className="flex items-center gap-2">
										<div className="h-9 w-9 rounded-full bg-blue-500/20 flex items-center justify-center text-[10px] font-bold text-blue-500">
											USDC
										</div>
										<span className="text-sm font-medium">
											USDC
										</span>
									</div>
									<span className="text-sm font-bold tabular-nums">
										{isUsdcLoading ? (
											<div className="h-4 w-16 bg-muted animate-pulse rounded" />
										) : (
											<span className="text-sm font-bold tabular-nums">
												{usdcBalance}
											</span>
										)}
									</span>
								</div>
							</motion.div>
						)}
					</AnimatePresence>

					<div className="w-full aspect-square bg-card/50 backdrop-blur-2xl border border-border/50 rounded-[3rem] shadow-2xl flex items-center justify-center relative">
						{isCountLoading ? (
							<Loader2 className="h-20 w-20 animate-spin text-primary/40" />
						) : (
							<AnimatePresence mode="popLayout">
								<motion.span
									key={count?.toString()}
									initial={{ opacity: 0, scale: 0.8 }}
									animate={{ opacity: 1, scale: 1 }}
									className={`text-9xl font-bold tracking-tighter tabular-nums ${isTxProcessing ? "text-muted-foreground opacity-50" : "text-foreground"}`}
								>
									{count?.toString() || "0"}
								</motion.span>
							</AnimatePresence>
						)}
					</div>

					<div className="w-full bg-card/40 backdrop-blur-xl border border-border/40 p-6 rounded-[2.5rem] shadow-xl flex items-center justify-between">
						<DecreaseButton
							disabled={isTxProcessing}
							onClick={() => handleExecuteTx(decreaseByOne)}
						/>
						<Button
							onClick={() => refetchCount()}
							variant="ghost"
							disabled={isTxProcessing}
							size="icon"
							className="h-12 w-12 rounded-full hover:bg-primary/10 transition-colors"
						>
							<RotateCcw className="h-6 w-6 text-muted-foreground" />
						</Button>
						<IncreaseButton
							disabled={isTxProcessing}
							onClick={() => handleExecuteTx(increaseByOne)}
						/>
					</div>

					<div className="w-full bg-card/40 backdrop-blur-xl border border-border/40 p-6 rounded-[2.5rem] shadow-xl space-y-4">
						<div className="space-y-2 text-center">
							<label className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/60 ml-1">
								Custom Step Value
							</label>

							<div className="relative">
								<Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
								<Input
									type="number"
									min={1}
									value={stepValue}
									onChange={(e) =>
										setStepValue(e.target.value)
									}
									className="pl-12 bg-background/40 border-border/40 h-12 rounded-xl text-center text-lg font-bold"
									placeholder="Step Value"
								/>
							</div>

							<div className="grid grid-cols-2 gap-3">
								<Button
									onClick={() =>
										handleExecuteTx(decreaseByStep)
									}
									variant="outline"
									disabled={isTxProcessing}
									className="h-12 rounded-xl border-border/40 hover:bg-destructive/10 transition-all font-bold"
								>
									<Minus className="mr-2 h-4 w-4" />
									{stepValue || 1}
								</Button>
								<Button
									onClick={() =>
										handleExecuteTx(increaseByStep)
									}
									disabled={isTxProcessing}
									className="h-12 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition-all shadow-lg shadow-primary/20 font-bold"
								>
									<Plus className="mr-2 h-4 w-4" />
									{stepValue || 1}
								</Button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</main>
	);
}
