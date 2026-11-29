import {
  PublicKey,
  SystemProgram,
  Transaction,
  type Connection,
  type VersionedTransaction,
} from "@solana/web3.js";

/**
 * Contrato de firmante compatible con AnchorProvider (`Wallet` de @coral-xyz/anchor).
 */
export interface DevnetAnchorSigner {
  publicKey: PublicKey;
  signTransaction<T extends Transaction | VersionedTransaction>(tx: T): Promise<T>;
  signAllTransactions<T extends Transaction | VersionedTransaction>(
    txs: T[],
  ): Promise<T[]>;
}

export interface WalletAdapterSignerSource {
  publicKey: PublicKey | null;
  signTransaction?: <T extends Transaction | VersionedTransaction>(
    tx: T,
  ) => Promise<T>;
  signAllTransactions?: <T extends Transaction | VersionedTransaction>(
    txs: T[],
  ) => Promise<T[]>;
}

export interface SignedTxSubmissionResult {
  signature: string;
  slot: number | null;
}

/**
 * Valida y convierte una dirección Solana en base58 a PublicKey.
 */
export function parseSolanaPublicKey(address: string): PublicKey | null {
  const trimmed = address.trim();
  if (trimmed.length === 0) {
    return null;
  }
  try {
    return new PublicKey(trimmed);
  } catch {
    return null;
  }
}

/**
 * Acorta una dirección Solana para visualización compacta en UI móvil/escritorio.
 */
export function shortenAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) {
    return address;
  }
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/**
 * Construye un firmante compatible con Anchor a partir de una wallet Wallet Standard.
 */
export function createDevnetAnchorSigner(
  source: WalletAdapterSignerSource,
): DevnetAnchorSigner | null {
  if (!source.publicKey || !source.signTransaction) {
    return null;
  }

  const publicKey = source.publicKey;
  const signTransaction = source.signTransaction;
  const signAllTransactions =
    source.signAllTransactions ??
    (async <T extends Transaction | VersionedTransaction>(txs: T[]) => {
      const signed: T[] = [];
      for (const tx of txs) {
        signed.push(await signTransaction(tx));
      }
      return signed;
    });

  return {
    publicKey,
    signTransaction,
    signAllTransactions,
  };
}

/**
 * Construye una transacción mínima de verificación en Devnet (transferencia de 0 lamports a sí mismo)
 * para comprobar la firma de transacciones reales antes de invocar instrucciones Anchor.
 */
export async function buildDevnetProbeTransaction(
  connection: Connection,
  payer: PublicKey,
): Promise<Transaction> {
  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  const transaction = new Transaction({
    feePayer: payer,
    blockhash,
    lastValidBlockHeight,
  });

  transaction.add(
    SystemProgram.transfer({
      fromPubkey: payer,
      toPubkey: payer,
      lamports: 0,
    }),
  );

  return transaction;
}

/**
 * Firma y envía una transacción a Devnet esperando confirmación on-chain.
 */
export async function signSendAndConfirmTransaction(
  connection: Connection,
  signer: DevnetAnchorSigner,
  transaction: Transaction,
): Promise<SignedTxSubmissionResult> {
  const latest = await connection.getLatestBlockhash("confirmed");
  if (!transaction.recentBlockhash) {
    transaction.recentBlockhash = latest.blockhash;
  }
  if (!transaction.feePayer) {
    transaction.feePayer = signer.publicKey;
  }

  const signedTx = await signer.signTransaction(transaction);
  const raw = signedTx.serialize();
  const signature = await connection.sendRawTransaction(raw, {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });

  const confirmation = await connection.confirmTransaction(
    {
      signature,
      blockhash: transaction.recentBlockhash,
      lastValidBlockHeight: latest.lastValidBlockHeight,
    },
    "confirmed",
  );

  if (confirmation.value.err) {
    throw new Error(
      `La transacción falló en Devnet: ${JSON.stringify(confirmation.value.err)}`,
    );
  }

  return {
    signature,
    slot: confirmation.context.slot ?? null,
  };
}
