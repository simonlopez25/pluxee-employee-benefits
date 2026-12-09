from decimal import Decimal

import pytest

from app.schemas.balance import BenefitBalance, PackageBalance
from app.services.allocation import split_expense

COMIDA = 10
TRANSPORTE = 21


def _package(package_id: int, available: str, benefit_ids: list[int]) -> PackageBalance:
    amount = Decimal(available)
    return PackageBalance(
        package_id=package_id,
        package_name=f"Package {package_id}",
        assigned=amount,
        approved=Decimal("0.00"),
        pending=Decimal("0.00"),
        consumed=Decimal("0.00"),
        available=amount,
        benefits=[
            BenefitBalance(
                benefit_id=benefit_id,
                benefit_name=f"Benefit {benefit_id}",
                is_basic=True,
                consumed=Decimal("0.00"),
                available=amount,
            )
            for benefit_id in benefit_ids
        ],
    )


def _pablo_packages() -> list[PackageBalance]:
    multi = _package(1, "100.00", [COMIDA, TRANSPORTE])
    mono = _package(2, "60.00", [COMIDA])
    return [multi, mono]


def test_consumes_single_benefit_package_first() -> None:
    shares = dict(split_expense(_pablo_packages(), Decimal("40.00")))

    assert shares == {2: Decimal("40.00")}


def test_falls_back_to_multi_benefit_package_when_single_is_exhausted() -> None:
    shares = dict(split_expense(_pablo_packages(), Decimal("80.00")))

    assert shares == {2: Decimal("60.00"), 1: Decimal("20.00")}


def test_uses_full_balance_of_both_packages() -> None:
    shares = dict(split_expense(_pablo_packages(), Decimal("160.00")))

    assert shares == {2: Decimal("60.00"), 1: Decimal("100.00")}


@pytest.mark.parametrize(
    "amount",
    ["1.00", "59.99", "60.00", "60.01", "99.99", "160.00"],
)
def test_shares_sum_equals_expense_amount(amount: str) -> None:
    shares = split_expense(_pablo_packages(), Decimal(amount))
    total = sum((share for _, share in shares), Decimal("0.00"))

    assert total == Decimal(amount)
    assert all(share > 0 for _, share in shares)


def test_skips_packages_without_balance() -> None:
    drained = _package(3, "0.00", [COMIDA])
    multi = _package(1, "100.00", [COMIDA, TRANSPORTE])

    shares = dict(split_expense([drained, multi], Decimal("50.00")))

    assert shares == {1: Decimal("50.00")}


def test_raises_when_balance_does_not_cover_amount() -> None:
    with pytest.raises(ValueError):
        split_expense(_pablo_packages(), Decimal("160.01"))


def test_zero_amount_has_no_shares() -> None:
    assert split_expense(_pablo_packages(), Decimal("0.00")) == []
