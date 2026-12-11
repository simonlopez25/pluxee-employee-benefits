from __future__ import annotations

from decimal import Decimal

from app.schemas.balance import PackageBalance

ZERO = Decimal("0.00")


def split_expense(
    packages: list[PackageBalance], amount: Decimal
) -> list[tuple[int, Decimal]]:
    if amount <= ZERO:
        return []

    ordered = sorted(
        packages,
        key=lambda package: (len(package.benefits) > 1, package.package_id),
    )

    shares: list[tuple[int, Decimal]] = []
    remaining = amount
    for package in ordered:
        if remaining <= ZERO:
            break
        share = min(package.available, remaining)
        if share > ZERO:
            shares.append((package.package_id, share))
            remaining -= share

    if remaining > ZERO:
        raise ValueError("El saldo disponible no cubre el importe del gasto")

    return shares
